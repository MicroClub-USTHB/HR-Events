import { describe, expect, it } from 'vitest'
import { toCreateEventDto, toHrEvent } from '@/features/events/api/mappers'
import { eventDto } from '../../../mocks/handlers'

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
      isTeamBased: false,
    })

    expect(dto.startsAt).toBe('2026-11-02T09:00:00.000Z')
  })
})
