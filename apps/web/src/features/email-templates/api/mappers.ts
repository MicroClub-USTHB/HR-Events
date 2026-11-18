import { z } from 'zod'
import {
  EnumEmailStatusCodeError,
  EnumEventStatusCodeError,
  EnumPersonStatusCodeError,
  EnumWorkflowStatusCodeError,
} from '@hr-event/contracts'
import type {
  EmailDeliveryDto,
  EmailPreviewResult,
  EmailResendResult,
  EmailSendRequest,
  EmailSendResult,
  EmailTemplateDto,
  EmailTemplatePreviewDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  EmailDelivery,
  EmailTemplate,
  EmailTemplateError,
  ResendOutcome,
  SendOutcome,
  SendPreview,
  SendTarget,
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

export function toEmailDelivery(dto: EmailDeliveryDto): EmailDelivery {
  return {
    id: dto.id,
    eventPersonId: dto.eventPersonId,
    kind: dto.kind,
    status: dto.status,
    attempts: dto.attempts,
    recipientName: dto.recipientName,
    recipientEmail: dto.recipientEmail,
    errorSummary: dto.errorSummary,
    sentAt: dto.sentAt === null ? null : new Date(dto.sentAt),
    createdAt: new Date(dto.createdAt),
  }
}

// The sample is rendered like a template preview, so it is shown the same way: as text, never injected HTML.
export function toSendPreview(dto: EmailPreviewResult): SendPreview {
  return {
    recipientCount: dto.eligibleCount,
    sample: toTemplatePreview({
      subject: dto.sampleSubject,
      body: dto.sampleHtml,
    }),
  }
}

export function toSendOutcome(dto: EmailSendResult): SendOutcome {
  return {
    queued: dto.queued,
    alreadySent: dto.alreadySent,
    skippedStaff: dto.skippedStaff,
  }
}

export function toResendOutcome(dto: EmailResendResult): ResendOutcome {
  return { resent: dto.resent }
}

export function toSendTargetDto(target: SendTarget): EmailSendRequest {
  return {
    eventId: target.eventId,
    workflowId: target.workflowId,
    kind: target.kind,
  }
}

// Matched by statusCode, not HTTP status: several share 404 and 409.
const SEND_ERRORS: Partial<Record<number, string>> = {
  [EnumEmailStatusCodeError.noRecipients]:
    'Nobody in this workflow is waiting for this email.',
  [EnumEmailStatusCodeError.sendTemplateMissing]:
    'Some recipients have no template for this email. Add a default in Settings or an override for this event, then preview again.',
  [EnumEmailStatusCodeError.sendNotFound]:
    'This email no longer exists. Refresh the list.',
  [EnumEmailStatusCodeError.sendNotFailed]:
    'This email is not failed any more: it is already queued again or sent.',
  [EnumEventStatusCodeError.notFound]: 'This event no longer exists.',
  [EnumWorkflowStatusCodeError.notFound]:
    'This workflow no longer exists in this event. Choose another one.',
}

/** A failed preview, send, list or resend, put into words for an inline alert. */
export function toEmailSendError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return FALLBACK
  }
  if (error.status === 0) {
    return 'The server cannot be reached. Check your connection, then retry.'
  }
  // The api client is already taking the member to the sign-in page.
  if (error.status === 401) {
    return 'Your session has ended. Sign in again.'
  }
  if (error.status === 403) {
    return 'You do not have permission to send emails.'
  }
  const body = errorBodySchema.safeParse(error.body)
  const statusCode = body.success ? body.data.statusCode : undefined
  const known = statusCode === undefined ? undefined : SEND_ERRORS[statusCode]
  if (known) {
    return known
  }
  if (error.status === 400 || error.status === 422) {
    return 'The request was refused as invalid. Reload the page, then try again.'
  }
  return FALLBACK
}
