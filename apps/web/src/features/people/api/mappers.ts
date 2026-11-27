import { z } from 'zod'
import {
  EnumEventStatusCodeError,
  EnumPersonStatusCodeError,
  EnumTeamStatusCodeError,
} from '@hr-event/contracts'
import type {
  EventPersonDto,
  PersonMismatchDto,
  UpdateEventPersonDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  EventPerson,
  PersonMismatch,
  PeopleFilters,
  PeopleListParams,
  PersonError,
  UpdatePersonInput,
} from '../types'

// Field by field, so a new wire field never reaches the UI type unnoticed. The submission and "added by"
// fields are left out: no screen shows them yet (the submission link comes with issue #23).
export function toEventPerson(dto: EventPersonDto): EventPerson {
  return {
    id: dto.eventPersonId,
    personId: dto.personId,
    eventId: dto.eventId,
    typeId: dto.typeId,
    workflowId: dto.workflowId,
    stageId: dto.stageId,
    teamId: dto.teamId,
    teamTypedName: dto.teamTypedName,
    sourceSubmissionId: dto.sourceSubmissionId,
    name: dto.name,
    email: dto.email,
    discordId: dto.discordId,
    organization: dto.organization,
    phone: dto.phone,
    hasUnresolvedMismatch: dto.hasUnresolvedMismatch,
  }
}

// Field by field, like toEventPerson; who resolved it and when is not shown (only unresolved ones are listed).
export function toPersonMismatch(dto: PersonMismatchDto): PersonMismatch {
  const side = (person: PersonMismatchDto['keptPerson']) => ({
    personId: person.personId,
    eventPersonId: person.eventPersonId,
    name: person.name,
    email: person.email,
    discordId: person.discordId,
    organization: person.organization,
  })
  return {
    id: dto.id,
    keptPerson: side(dto.keptPerson),
    otherPerson: side(dto.otherPerson),
  }
}

// One cache entry per real query: a blank search or an empty filter is no filter.
export function toPeopleListParams(
  eventId: string,
  filters: PeopleFilters,
): PeopleListParams {
  const { page, pageSize, search, teamId, personTypeId } = filters
  const term = search?.trim()
  return {
    eventId,
    page,
    pageSize,
    ...(term ? { search: term } : {}),
    ...(teamId ? { teamId } : {}),
    ...(personTypeId ? { personTypeId } : {}),
  }
}

// Only the fields that changed reach the API; an unchanged field is not sent at all, `null` clears one.
export function toUpdatePersonDto(
  input: UpdatePersonInput,
): UpdateEventPersonDto {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  )
}

// The API's error body: a 5-digit statusCode, and per-field errors when the input is invalid.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface PersonErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: several share 409. `field` puts the message under that form field.
// A team assignment can also fail on the team or the event, so those codes are mapped too.
const PERSON_ERRORS: Partial<Record<number, PersonErrorText>> = {
  [EnumPersonStatusCodeError.eventPersonNotFound]: {
    message: 'This person is no longer in this event.',
  },
  [EnumPersonStatusCodeError.personNotFound]: {
    message: 'This person no longer exists.',
  },
  [EnumPersonStatusCodeError.eventPersonNotParticipant]: {
    message: 'Only participants can be in a team.',
  },
  [EnumPersonStatusCodeError.eventPersonTeamEventMismatch]: {
    message: 'This team belongs to another event.',
  },
  [EnumPersonStatusCodeError.emailTaken]: {
    message: 'This email already belongs to another person.',
    field: 'email',
  },
  [EnumPersonStatusCodeError.discordIdTaken]: {
    message: 'This Discord ID already belongs to another person.',
    field: 'discordId',
  },
  [EnumPersonStatusCodeError.mismatchNotFound]: {
    message: 'This mismatch no longer exists.',
  },
  [EnumPersonStatusCodeError.mismatchAlreadyResolved]: {
    message: 'This mismatch was already resolved.',
  },
  [EnumTeamStatusCodeError.notFound]: {
    message: 'This team no longer exists.',
  },
  [EnumTeamStatusCodeError.archived]: {
    message: 'An archived team cannot take people.',
  },
  [EnumEventStatusCodeError.notFound]: {
    message: 'This event no longer exists.',
  },
  [EnumEventStatusCodeError.archived]: {
    message: 'The people of an archived event cannot be changed.',
  },
}

const FALLBACK = 'Something went wrong. Try again.'

export function toPersonError(error: unknown): PersonError {
  if (!(error instanceof ApiError)) {
    return { message: FALLBACK, fields: {} }
  }
  if (error.status === 0) {
    return {
      message:
        'The server cannot be reached. Check your connection, then retry.',
      fields: {},
    }
  }
  if (error.status === 403) {
    return { message: 'You do not have permission to do this.', fields: {} }
  }
  // MCID answers the membership checks; the API fails closed while it is down.
  if (error.status === 503) {
    return {
      message:
        'The club directory cannot be reached right now. Try again in a moment.',
      fields: {},
    }
  }

  const body = errorBodySchema.safeParse(error.body)
  const statusCode = body.success ? body.data.statusCode : undefined
  const known = statusCode === undefined ? undefined : PERSON_ERRORS[statusCode]
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  // The person routes answer invalid input with a 400 (other modules use 422); both carry `errors`.
  const fieldErrors = body.success ? (body.data.errors ?? []) : []
  if (
    (error.status === 400 || error.status === 422) &&
    fieldErrors.length > 0
  ) {
    const fields: Partial<Record<string, string>> = {}
    // The first message per field is the one shown.
    for (const { path, message } of fieldErrors) {
      fields[path] ??= message
    }
    return { message: 'Check the highlighted fields.', fields }
  }

  return { message: FALLBACK, fields: {} }
}
