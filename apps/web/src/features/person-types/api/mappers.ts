import { z } from 'zod'
import { EnumPersonStatusCodeError } from '@hr-event/contracts'
import type { PersonTypeDto } from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type { PersonType, PersonTypeError } from '../types'

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toPersonType(dto: PersonTypeDto): PersonType {
  return {
    id: dto.id,
    name: dto.name,
    builtin: dto.isBuiltin,
    archived: dto.archivedAt !== null,
  }
}

// The API's error body: a 5-digit statusCode, and per-field errors when the input is invalid.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface PersonTypeErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: several share 409. `field` puts the message under that form field.
const PERSON_TYPE_ERRORS: Partial<Record<number, PersonTypeErrorText>> = {
  [EnumPersonStatusCodeError.notFound]: {
    message: 'This person type no longer exists.',
  },
  [EnumPersonStatusCodeError.nameTaken]: {
    message: 'A person type with this name already exists.',
    field: 'name',
  },
  [EnumPersonStatusCodeError.builtinLocked]: {
    message: 'Built-in types (staff, participant) cannot be changed.',
  },
  [EnumPersonStatusCodeError.archived]: {
    message: 'An archived person type cannot be changed.',
  },
}

const FALLBACK = 'Something went wrong. Try again.'

export function toPersonTypeError(error: unknown): PersonTypeError {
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
  const known =
    statusCode === undefined ? undefined : PERSON_TYPE_ERRORS[statusCode]
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  // The person-type routes answer invalid input with a 400 (other modules use 422); both carry `errors`.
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
