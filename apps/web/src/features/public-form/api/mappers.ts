import { z } from 'zod'
import type {
  PublicFormDto,
  SubmitAnswersRequestDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  PublicForm,
  PublicFormSubmitAnswers,
  PublicFormFailure,
  PublicFormFieldErrors,
} from '../types'

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toPublicForm(dto: PublicFormDto): PublicForm {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description,
    slug: dto.slug,
    // The API orders fields by position; never trust the array order it happened to send.
    fields: [...dto.fields]
      .sort((a, b) => a.position - b.position)
      .map((field) => ({
        id: field.id,
        key: field.key,
        type: field.type,
        label: field.label,
        helpText: field.helpText,
        required: field.required,
        options: field.options ? [...field.options] : [],
        settings: field.settings ? { ...field.settings } : null,
        position: field.position,
      })),
  }
}

// Trimming here keeps a stray space from failing the API's format checks; the API still decides.
export function toSubmitAnswersDto(
  answers: PublicFormSubmitAnswers,
): SubmitAnswersRequestDto {
  const payload: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(answers)) {
    payload[key] = Array.isArray(value)
      ? [...value]
      : typeof value === 'string'
        ? value.trim()
        : value
  }
  return { answers: payload }
}

const errorBodySchema = z.object({
  message: z.string().optional(),
  metadata: z
    .object({
      errors: z
        .array(z.object({ field: z.string(), message: z.string() }))
        .optional(),
    })
    .optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

type ErrorBody = z.infer<typeof errorBodySchema>

function parseErrorBody(body: unknown): ErrorBody {
  const parsed = errorBodySchema.safeParse(body)
  return parsed.success ? parsed.data : {}
}

// The submission module lists `{ field, message }` in metadata; request validation uses `{ path, message }`.
// The first message per field is the one shown.
export function toFieldErrors(error: unknown): PublicFormFieldErrors {
  if (!(error instanceof ApiError)) {
    return {}
  }
  const body = parseErrorBody(error.body)
  const fields: PublicFormFieldErrors = {}
  for (const { field, message } of body.metadata?.errors ?? []) {
    fields[field] ??= message
  }
  for (const { path, message } of body.errors ?? []) {
    // Request-schema errors name the body root (`answers.email`); the answer's key is the field.
    const key = path.startsWith('answers.')
      ? path.slice('answers.'.length)
      : path
    fields[key] ??= message
  }
  return fields
}

// Each state is worded for a participant: no technical detail, and the closed form is not an error.
// `badRequestIsNotFound` is off when sending answers: there a 400 is a failed request, not a malformed link.
export function toPublicFormFailure(
  error: unknown,
  fallback = 'The form could not be loaded. Try again.',
  badRequestIsNotFound = true,
): PublicFormFailure {
  if (!(error instanceof ApiError)) {
    return { kind: 'error', message: fallback }
  }
  // A malformed slug reaches the API as a 400: it names no form, like an unknown one.
  if (error.status === 404 || (badRequestIsNotFound && error.status === 400)) {
    return {
      kind: 'not-found',
      message:
        'This link does not point to a form. Check the link you were given.',
    }
  }
  if (error.status === 410) {
    return {
      kind: 'closed',
      message: 'This form is no longer accepting answers.',
    }
  }
  if (error.status === 429) {
    return {
      kind: 'rate-limited',
      message:
        'Too many attempts from this connection. Wait a minute, then try again.',
    }
  }
  if (error.status === 0) {
    return {
      kind: 'error',
      message:
        'The server cannot be reached. Check your connection, then retry.',
    }
  }
  if (error.status >= 500) {
    return {
      kind: 'error',
      message:
        'The server or Micro Club ID did not answer. Try again in a moment.',
    }
  }
  return { kind: 'error', message: fallback }
}
