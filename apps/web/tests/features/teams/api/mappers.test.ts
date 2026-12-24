import { describe, expect, it } from 'vitest'
import { EnumTeamStatusCodeError } from '@hr-event/contracts'
import {
  toCreateTeamDto,
  toTeam,
  toTeamComment,
  toTeamError,
  toUpdateTeamDto,
} from '@/features/teams/api/mappers'
import { ApiError } from '@/shared/types'
import { teamDto } from '../../../mocks/handlers'

describe('teams mappers', () => {
  it('keeps the wire fields and derives archived and approved', () => {
    const team = toTeam(teamDto)

    expect(team).toEqual({
      id: teamDto.id,
      eventId: teamDto.eventId,
      name: 'Team Alpha',
      description: 'Hackathon, track A',
      archived: false,
      approved: true,
    })
  })

  it('marks a team without approvedAt as waiting for approval', () => {
    expect(toTeam({ ...teamDto, approvedAt: null }).approved).toBe(false)
  })

  it('marks a team with archivedAt as archived', () => {
    expect(
      toTeam({ ...teamDto, archivedAt: '2026-11-03T10:00:00.000Z' }).archived,
    ).toBe(true)
  })

  it('sends every create field', () => {
    expect(
      toCreateTeamDto({
        eventId: teamDto.eventId,
        name: 'Team Alpha',
        description: '',
      }),
    ).toEqual({
      eventId: teamDto.eventId,
      name: 'Team Alpha',
      description: '',
    })
  })

  it('sends only the changed fields on an update', () => {
    expect(toUpdateTeamDto({ name: 'Food', description: undefined })).toEqual({
      name: 'Food',
    })
    // An emptied description is a change, so it is sent.
    expect(toUpdateTeamDto({ description: '' })).toEqual({ description: '' })
  })
})

describe('toTeamError', () => {
  const apiError = (status: number, body?: unknown) =>
    new ApiError(status, 'Request failed', body)

  it('puts a taken name under the name field', () => {
    expect(toTeamError(apiError(409, { statusCode: 51101 }))).toEqual({
      message: 'A team with this name already exists in this event.',
      fields: { name: 'A team with this name already exists in this event.' },
    })
  })

  it('tells apart the 409 codes by statusCode', () => {
    expect(toTeamError(apiError(409, { statusCode: 51102 })).message).toBe(
      'An archived team cannot be changed.',
    )
    expect(toTeamError(apiError(409, { statusCode: 51002 })).message).toBe(
      'The teams of an archived event cannot be changed.',
    )
  })

  it('names a missing team or event', () => {
    expect(toTeamError(apiError(404, { statusCode: 51100 })).message).toBe(
      'This team no longer exists.',
    )
    expect(toTeamError(apiError(404, { statusCode: 51000 })).message).toBe(
      'This event no longer exists.',
    )
  })

  it('attaches invalid-input errors (400) to their fields', () => {
    expect(
      toTeamError(
        apiError(400, {
          statusCode: 400,
          errors: [
            { path: 'name', message: 'Too long' },
            { path: 'name', message: 'Second message' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { name: 'Too long' },
    })
  })

  it('explains network failures and missing permission', () => {
    expect(toTeamError(apiError(0)).message).toBe(
      'The server cannot be reached. Check your connection, then retry.',
    )
    expect(toTeamError(apiError(403)).message).toBe(
      'You do not have permission to do this.',
    )
  })

  it('falls back to a generic message', () => {
    expect(toTeamError(apiError(500)).message).toBe(
      'Something went wrong. Try again.',
    )
    expect(toTeamError(new Error('boom')).message).toBe(
      'Something went wrong. Try again.',
    )
  })
})

describe('team comments', () => {
  it('maps a comment, with its date as a Date', () => {
    expect(
      toTeamComment({
        id: 'c1',
        teamId: 't1',
        authorDiscordId: '123456789012345678',
        authorName: 'Sara B.',
        body: 'Note',
        createdAt: '2026-11-27T10:00:00.000Z',
      }),
    ).toEqual({
      id: 'c1',
      teamId: 't1',
      authorDiscordId: '123456789012345678',
      authorName: 'Sara B.',
      body: 'Note',
      createdAt: new Date('2026-11-27T10:00:00.000Z'),
    })
  })

  it('words a comment that no longer exists', () => {
    expect(
      toTeamError(
        new ApiError(404, 'Not found', {
          statusCode: EnumTeamStatusCodeError.commentNotFound,
        }),
      ).message,
    ).toBe('This comment no longer exists.')
  })
})
