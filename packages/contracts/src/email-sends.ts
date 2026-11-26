// Wire shapes of the email sends (S14): camelCase, ISO-8601 strings.
import type { EmailTemplateKind } from './email-templates.js'

export const EMAIL_SEND_STATUSES = [
  'pending',
  'sending',
  'sent',
  'failed',
] as const

export type EmailSendStatus = (typeof EMAIL_SEND_STATUSES)[number]

/** Body of POST email/send and POST email/preview. */
export interface EmailSendRequest {
  eventId: string
  workflowId: string
  kind: EmailTemplateKind
}

/** Result of POST email/send: 202 Accepted, the worker delivers in batches. */
export interface EmailSendResult {
  queued: number
  alreadySent: number
  skippedStaff: number
}

/** Result of POST email/preview: the count HR reviews before sending. */
export interface EmailPreviewResult {
  eligibleCount: number
  sampleSubject: string
  /** HTML, everything escaped; line breaks as `<br>` */
  sampleHtml: string
}

/** One recipient's delivery of one email kind. */
export interface EmailDeliveryDto {
  id: string
  eventId: string
  eventPersonId: string
  kind: EmailTemplateKind
  status: EmailSendStatus
  attempts: number
  /** Snapshot taken when the send was queued. */
  recipientEmail: string
  /** Snapshot taken when the send was queued. */
  recipientName: string
  errorSummary: string | null
  sentAt: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

/** Query of GET email/list. */
export interface EmailDeliveryListParams {
  eventId: string
  status?: EmailSendStatus
  kind?: EmailTemplateKind
}

/** Body of POST email/resend-failed. */
export interface EmailResendFailedRequest {
  eventId: string
  kind: EmailTemplateKind
}

/** Result of POST email/resend-failed. */
export interface EmailResendResult {
  resent: number
  /** Rows of the event and kind that were not failed, so left untouched. */
  skipped: number
}
