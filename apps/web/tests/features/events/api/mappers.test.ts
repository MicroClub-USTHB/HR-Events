import { describe, expect, it } from 'vitest'
import {
  toCreateEventDto,
  toEventError,
  toEventListFilters,
  toEventPhase,
  toHrEvent,
  toUpdateEventDto,
} from '@/features/events/api/mappers'
import { ApiError } from '@/shared/types'
import { eventDto, phaseDto } from '../../../mocks/handlers'

describe('events mappers', () => {
  it('turns ISO strings into Dates and derives archived', () => {
    const event = toHrEvent(eventDto)

    expect(event.startsAt).toEqual(new Date('2026-11-01T09:00:00.000Z'))
    expect(event.archived).toBe(false)
  })

  it('marks an event with archivedAt as archived', () => {
    expect(
      toHrEvent({ ...eventDto, archivedAt: '2026-12-01T00:00:00.000Z' })
        .archived,
    ).toBe(true)
  })

  it('serialises Dates back to ISO strings for the API', () => {
    const dto = toCreateEventDto({
      name: 'CTF',
      startsAt: new Date('2026-11-02T09:00:00.000Z'),
      endsAt: new Date('2026-11-02T18:00:00.000Z'),
      location: 'USTHB',
      description: '',
      phaseId: '1a043186-fdd7-4d02-9bb7-9ac2f5b030db',
    })

    expect(dto.startsAt).toBe('2026-11-02T09:00:00.000Z')
    expect(dto.phaseId).toBe('1a043186-fdd7-4d02-9bb7-9ac2f5b030db')
  })

  it('sends only the changed fields of an edit, dates as ISO strings', () => {
    expect(
      toUpdateEventDto({
        name: 'CTF finals',
        endsAt: new Date('2026-11-02T20:00:00.000Z'),
        location: undefined,
      }),
    ).toEqual({ name: 'CTF finals', endsAt: '2026-11-02T20:00:00.000Z' })
  })

  it('sends a phase change on its own', () => {
    expect(toUpdateEventDto({ phaseId: phaseDto.id })).toEqual({
      phaseId: phaseDto.id,
    })
  })
})

describe('event list filters', () => {
  const base = { page: 1, pageSize: 20, includeArchived: false }

  it('trims the search', () => {
    expect(toEventListFilters({ ...base, search: '  hack ' })).toEqual({
      ...base,
      search: 'hack',
    })
  })

  it('drops a blank search and an empty phase, so they share the unfiltered cache entry', () => {
    expect(toEventListFilters({ ...base, search: '   ', phaseId: '' })).toEqual(
      base,
    )
  })

  it('keeps the phase filter', () => {
    expect(toEventListFilters({ ...base, phaseId: phaseDto.id })).toEqual({
      ...base,
      phaseId: phaseDto.id,
    })
  })
})

describe('phase mapper', () => {
  it('maps a phase as is', () => {
    expect(toEventPhase(phaseDto)).toEqual({
      id: phaseDto.id,
      name: 'Planning',
      position: 1,
    })
  })
})

describe('toEventError', () => {
  const apiError = (status: number, body?: unknown) =>
    new ApiError(status, 'Request failed', body)

  it('puts "end before start" under the end date field', () => {
    expect(toEventError(apiError(400, { statusCode: 51001 }))).toEqual({
      message: 'The end must be after the start.',
      fields: { endsAt: 'The end must be after the start.' },
    })
  })

  it('puts a taken phase name under the name field', () => {
    expect(toEventError(apiError(409, { statusCode: 51004 })).fields).toEqual({
      name: 'A phase with this name already exists.',
    })
  })

  it('tells apart the 409 codes by statusCode', () => {
    expect(toEventError(apiError(409, { statusCode: 51005 })).message).toBe(
      'This phase is used by an event, so it cannot be deleted.',
    )
    expect(toEventError(apiError(409, { statusCode: 51002 })).message).toBe(
      'An archived event cannot be changed.',
    )
    expect(toEventError(apiError(409, { statusCode: 51007 })).message).toBe(
      'The phase list is full (100 phases at most).',
    )
  })

  it('maps 422 validation errors to their fields, first message per field', () => {
    const error = apiError(422, {
      statusCode: 5040,
      errors: [
        { path: 'name', message: 'Required' },
        { path: 'name', message: 'Too short' },
        { path: 'location', message: 'Required' },
      ],
    })

    expect(toEventError(error)).toEqual({
      message: 'Check the highlighted fields.',
      fields: { name: 'Required', location: 'Required' },
    })
  })

  it('explains a network failure and a missing permission', () => {
    expect(toEventError(apiError(0)).message).toMatch(/cannot be reached/)
    expect(toEventError(apiError(403)).message).toMatch(/permission/)
  })

  it('falls back to a generic message for an unknown code or a non-API error', () => {
    expect(toEventError(apiError(500, { statusCode: 99999 }))).toEqual({
      message: 'Something went wrong. Try again.',
      fields: {},
    })
    expect(toEventError(apiError(500, 'not json'))).toEqual({
      message: 'Something went wrong. Try again.',
      fields: {},
    })
    expect(toEventError(new Error('bug')).fields).toEqual({})
  })
})
