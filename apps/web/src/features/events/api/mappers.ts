import { z } from 'zod'
import { EnumEventStatusCodeError } from '@hr-event/contracts'
import type {
  CreateEventDto,
  EventDto,
  EventPhaseDto,
  UpdateEventDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  CreateEventInput,
  EventError,
  EventFilters,
  EventPhase,
  HrEvent,
  UpdateEventInput,
} from '../types'

export function toHrEvent(dto: EventDto): HrEvent {
  return {
    ...dto,
    startsAt: new Date(dto.startsAt),
    endsAt: new Date(dto.endsAt),
    archived: dto.archivedAt !== null,
  }
}

export function toCreateEventDto(input: CreateEventInput): CreateEventDto {
  return {
    ...input,
    startsAt: input.startsAt.toISOString(),
    endsAt: input.endsAt.toISOString(),
  }
}

// Only the fields that changed reach the API; an unchanged field is not sent at all.
export function toUpdateEventDto(input: UpdateEventInput): UpdateEventDto {
  const { startsAt, endsAt, ...rest } = input
  const dto: UpdateEventDto = Object.fromEntries(
    Object.entries(rest).filter(([, value]) => value !== undefined),
  )
  if (startsAt) {
    dto.startsAt = startsAt.toISOString()
  }
  if (endsAt) {
    dto.endsAt = endsAt.toISOString()
  }
  return dto
}

// One cache entry per real query: a blank search is no search (the API also refuses an empty one).
export function toEventListFilters(filters: EventFilters): EventFilters {
  const { search, phaseId, ...rest } = filters
  const term = search?.trim()
  return {
    ...rest,
    ...(term ? { search: term } : {}),
    ...(phaseId ? { phaseId } : {}),
  }
}

export function toEventPhase(dto: EventPhaseDto): EventPhase {
  return { id: dto.id, name: dto.name, position: dto.position }
}

// The API's error body: a 5-digit statusCode, and per-field errors on a 422.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface EventErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: four of these share 409. `field` puts the message under that form field.
// The codes come from @hr-event/contracts, the list the API raises; `satisfies` makes every code need a message.
const EVENT_ERRORS: Partial<Record<number, EventErrorText>> = {
  [EnumEventStatusCodeError.notFound]: {
    message: 'This event no longer exists.',
  },
  [EnumEventStatusCodeError.invalidDates]: {
    message: 'The end must be after the start.',
    field: 'endsAt',
  },
  [EnumEventStatusCodeError.archived]: {
    message: 'An archived event cannot be changed.',
  },
  [EnumEventStatusCodeError.phaseNotFound]: {
    message: 'This phase no longer exists.',
    field: 'phaseId',
  },
  [EnumEventStatusCodeError.phaseNameTaken]: {
    message: 'A phase with this name already exists.',
    field: 'name',
  },
  [EnumEventStatusCodeError.phaseInUse]: {
    message: 'This phase is used by an event, so it cannot be deleted.',
  },
  [EnumEventStatusCodeError.phaseReorderInvalid]: {
    message: 'The phase list changed meanwhile. Reload it, then try again.',
  },
  [EnumEventStatusCodeError.phaseListFull]: {
    message: 'The phase list is full (100 phases at most).',
  },
} satisfies Record<EnumEventStatusCodeError, EventErrorText>

const FALLBACK = 'Something went wrong. Try again.'

export function toEventError(error: unknown): EventError {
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
  const known = statusCode === undefined ? undefined : EVENT_ERRORS[statusCode]
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  const fieldErrors = body.success ? (body.data.errors ?? []) : []
  if (error.status === 422 && fieldErrors.length > 0) {
    const fields: Partial<Record<string, string>> = {}
    // The first message per field is the one shown.
    for (const { path, message } of fieldErrors) {
      fields[path] ??= message
    }
    return { message: 'Check the highlighted fields.', fields }
  }

  return { message: FALLBACK, fields: {} }
}
