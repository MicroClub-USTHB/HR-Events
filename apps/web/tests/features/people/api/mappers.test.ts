import { describe, expect, it } from 'vitest'
import {
  toEventPerson,
  toPeopleListParams,
  toPersonError,
  toPersonMismatch,
  toUpdatePersonDto,
} from '@/features/people/api/mappers'
import { ApiError } from '@/shared/types'
import {
  mismatchDto,
  participantPersonDto,
  teamDto,
} from '../../../mocks/handlers'

describe('people mappers', () => {
  it('maps the event person field by field, under its eventPersonId', () => {
    expect(toEventPerson(participantPersonDto)).toEqual({
      id: participantPersonDto.eventPersonId,
      personId: participantPersonDto.personId,
      eventId: participantPersonDto.eventId,
      typeId: participantPersonDto.typeId,
      workflowId: participantPersonDto.workflowId,
      stageId: participantPersonDto.stageId,
      teamId: teamDto.id,
      teamTypedName: null,
      sourceSubmissionId: null,
      name: 'Amina K.',
      email: 'amina@example.com',
      discordId: '234567890123456789',
      organization: null,
      phone: null,
      hasUnresolvedMismatch: false,
    })
  })

  it('maps a mismatch with both sides, keeping a side outside the event', () => {
    const mismatch = toPersonMismatch(mismatchDto)
    expect(mismatch).toEqual({
      id: mismatchDto.id,
      keptPerson: mismatchDto.keptPerson,
      otherPerson: mismatchDto.otherPerson,
    })
    expect(mismatch.otherPerson.eventPersonId).toBeNull()
  })

  it('words the mismatch refusals', () => {
    const refusal = (statusCode: number) =>
      toPersonError(new ApiError(409, 'Conflict', { statusCode })).message
    expect(refusal(51212)).toBe('This mismatch no longer exists.')
    expect(refusal(51213)).toBe('This mismatch was already resolved.')
  })

  it('builds the list query from the event and the filters', () => {
    expect(
      toPeopleListParams('event-1', {
        page: 2,
        pageSize: 20,
        search: '  amina ',
        teamId: 'team-1',
      }),
    ).toEqual({
      eventId: 'event-1',
      page: 2,
      pageSize: 20,
      search: 'amina',
      teamId: 'team-1',
    })
  })

  it('leaves a blank search and empty filters out of the list query', () => {
    expect(
      toPeopleListParams('event-1', {
        page: 1,
        pageSize: 20,
        search: '   ',
        teamId: '',
        personTypeId: undefined,
      }),
    ).toEqual({ eventId: 'event-1', page: 1, pageSize: 20 })
  })

  it('sends only the changed fields on an update, and null to clear one', () => {
    expect(
      toUpdatePersonDto({
        name: 'Amina Kaci',
        email: undefined,
        phone: null,
      }),
    ).toEqual({ name: 'Amina Kaci', phone: null })
  })
})

describe('toPersonError', () => {
  const apiError = (status: number, body?: unknown) =>
    new ApiError(status, 'Request failed', body)

  it('puts a taken email under the email field', () => {
    expect(toPersonError(apiError(409, { statusCode: 51210 }))).toEqual({
      message: 'This email already belongs to another person.',
      fields: { email: 'This email already belongs to another person.' },
    })
  })

  it('puts a taken Discord ID under the Discord ID field', () => {
    expect(toPersonError(apiError(409, { statusCode: 51211 })).fields).toEqual({
      discordId: 'This Discord ID already belongs to another person.',
    })
  })

  it('words the team refusals', () => {
    expect(toPersonError(apiError(409, { statusCode: 51206 })).message).toBe(
      'Only participants can be in a team.',
    )
    expect(toPersonError(apiError(409, { statusCode: 51207 })).message).toBe(
      'This team belongs to another event.',
    )
    expect(toPersonError(apiError(409, { statusCode: 51102 })).message).toBe(
      'An archived team cannot take people.',
    )
    expect(toPersonError(apiError(404, { statusCode: 51100 })).message).toBe(
      'This team no longer exists.',
    )
  })

  it('words a missing event person and an archived event', () => {
    expect(toPersonError(apiError(404, { statusCode: 51204 })).message).toBe(
      'This person is no longer in this event.',
    )
    expect(toPersonError(apiError(409, { statusCode: 51002 })).message).toBe(
      'The people of an archived event cannot be changed.',
    )
  })

  it('attaches the invalid fields of a 400', () => {
    expect(
      toPersonError(
        apiError(400, {
          errors: [
            { path: 'email', message: 'Invalid email' },
            { path: 'email', message: 'Too long' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { email: 'Invalid email' },
    })
  })

  it('explains a network failure, a refusal and an MCID outage', () => {
    expect(toPersonError(apiError(0)).message).toBe(
      'The server cannot be reached. Check your connection, then retry.',
    )
    expect(toPersonError(apiError(403)).message).toBe(
      'You do not have permission to do this.',
    )
    expect(toPersonError(apiError(503)).message).toBe(
      'The club directory cannot be reached right now. Try again in a moment.',
    )
  })

  it('falls back for anything else', () => {
    expect(toPersonError(new Error('boom'))).toEqual({
      message: 'Something went wrong. Try again.',
      fields: {},
    })
  })
})
