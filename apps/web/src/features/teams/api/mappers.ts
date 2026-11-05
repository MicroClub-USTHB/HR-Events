import { z } from 'zod'
import { EnumEventStatusCodeError } from '@hr-event/contracts'
import type { CreateTeamDto, TeamDto } from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  CreateTeamInput,
  Team,
  TeamError,
  UpdateTeamInput,
} from '../types'

// The contracts have no update body yet: the API takes the create fields but eventId, every one optional.
export type UpdateTeamDto = Partial<Pick<CreateTeamDto, 'name' | 'description'>>

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toTeam(dto: TeamDto): Team {
  return {
    id: dto.id,
    eventId: dto.eventId,
    name: dto.name,
    description: dto.description,
    archived: dto.archivedAt !== null,
  }
}

export function toCreateTeamDto(input: CreateTeamInput): CreateTeamDto {
  return { ...input }
}

// Only the fields that changed reach the API; an unchanged field is not sent at all.
export function toUpdateTeamDto(input: UpdateTeamInput): UpdateTeamDto {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  )
}

// The status codes of the API's team module (apps/api team.status-code.enum.ts); not in the contracts yet.
const TeamStatusCode = {
  notFound: 51100,
  nameTaken: 51101,
  archived: 51102,
} as const

// The API's error body: a 5-digit statusCode, and per-field errors when the input is invalid.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface TeamErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: several share 409. `field` puts the message under that form field.
// A team call can also fail on its event (missing or archived), so those codes are mapped too.
const TEAM_ERRORS: Partial<Record<number, TeamErrorText>> = {
  [TeamStatusCode.notFound]: { message: 'This team no longer exists.' },
  [TeamStatusCode.nameTaken]: {
    message: 'A team with this name already exists in this event.',
    field: 'name',
  },
  [TeamStatusCode.archived]: {
    message: 'An archived team cannot be changed.',
  },
  [EnumEventStatusCodeError.notFound]: {
    message: 'This event no longer exists.',
  },
  [EnumEventStatusCodeError.archived]: {
    message: 'The teams of an archived event cannot be changed.',
  },
}

const FALLBACK = 'Something went wrong. Try again.'

export function toTeamError(error: unknown): TeamError {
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

  const body = errorBodySchema.safeParse(error.body)
  const statusCode = body.success ? body.data.statusCode : undefined
  const known = statusCode === undefined ? undefined : TEAM_ERRORS[statusCode]
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  // The team routes answer invalid input with a 400 (other modules use 422); both carry `errors`.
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
