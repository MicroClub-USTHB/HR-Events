import { z } from 'zod'
import {
  EnumEmailStatusCodeError,
  EnumEventStatusCodeError,
  EnumPersonStatusCodeError,
} from '@hr-event/contracts'
import type {
  EmailTemplateDto,
  EmailTemplatePreviewDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  EmailTemplate,
  EmailTemplateError,
  TemplatePreview,
} from '../types'

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toEmailTemplate(dto: EmailTemplateDto): EmailTemplate {
  return {
    id: dto.id,
    eventId: dto.eventId,
    personTypeId: dto.personTypeId,
    kind: dto.kind,
    subject: dto.subject,
    body: dto.body,
    updatedBy: dto.updatedBy,
  }
}

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
}

// The API renders the body as escaped HTML with `<br>` line breaks (the way it is mailed). The page never injects
// that HTML: it splits on the breaks and turns the five escapes back into text, which React then shows as text.
export function toTemplatePreview(
  dto: EmailTemplatePreviewDto,
): TemplatePreview {
  return {
    subject: dto.subject,
    lines: dto.body
      .split(/<br>\r?\n?/)
      .map((line) =>
        line.replace(
          /&(?:amp|lt|gt|quot|#39);/g,
          (entity) => HTML_ENTITIES[entity] ?? entity,
        ),
      ),
  }
}

// The API's error body: a 5-digit statusCode, per-field errors on invalid input, and the unknown variables' names.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
  metadata: z.object({ unknown: z.array(z.string()).optional() }).optional(),
})

interface TemplateErrorText {
  message: string
  field?: string
}

// Matched by statusCode, not HTTP status: several share 404.
const TEMPLATE_ERRORS: Partial<Record<number, TemplateErrorText>> = {
  [EnumEmailStatusCodeError.notFound]: {
    message: 'This template no longer exists. Reload the page.',
  },
  [EnumEmailStatusCodeError.duplicateScope]: {
    message:
      'A template for this email and person type already exists here. Reload the page and edit it instead.',
  },
  [EnumEventStatusCodeError.notFound]: {
    message: 'This event no longer exists.',
  },
  [EnumPersonStatusCodeError.notFound]: {
    message: 'This person type no longer exists.',
  },
  [EnumPersonStatusCodeError.archived]: {
    message: 'This person type is archived: choose another one.',
  },
}

const FALLBACK = 'Something went wrong. Try again.'

export const formatVariable = (name: string) => `{{${name}}}`

export function toEmailTemplateError(error: unknown): EmailTemplateError {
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

  if (statusCode === EnumEmailStatusCodeError.unknownVariable) {
    const unknown = body.success ? (body.data.metadata?.unknown ?? []) : []
    const message =
      unknown.length > 0
        ? `Unknown variables: ${unknown.map(formatVariable).join(', ')}. Use the variable list.`
        : 'The template uses a variable that is not allowed. Use the variable list.'
    return { message, fields: { body: message } }
  }

  const known =
    statusCode === undefined ? undefined : TEMPLATE_ERRORS[statusCode]
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  // Invalid input is a 400 here (other modules use 422); both carry `errors`.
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
