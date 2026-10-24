// Keep this package dependency-free: wire types and constants only.

// ─── Enums ───────────────────────────────────────────────────────────

export const EmailKind = {
  accepted: 'accepted',
  waitlisted: 'waitlisted',
  rejected: 'rejected',
} as const
export type EmailKind = (typeof EmailKind)[keyof typeof EmailKind]

export const DeliveryStatus = {
  pending: 'pending',
  sending: 'sending',
  sent: 'sent',
  failed: 'failed',
} as const
export type DeliveryStatus = (typeof DeliveryStatus)[keyof typeof DeliveryStatus]

// ─── Request / Response shapes ───────────────────────────────────────

export interface EmailSendRequest {
  eventId: string
  workflowId: string
  kind: EmailKind
}

export interface EmailSendResult {
  queued: number
  alreadySent: number
  skippedStaff: number
}

export interface EmailPreviewRequest {
  eventId: string
  workflowId: string
  kind: EmailKind
}

export interface EmailPreviewResult {
  eligibleCount: number
  sampleHtml: string
  sampleSubject: string
}

export interface DeliveryRecord {
  id: string
  eventId: string
  recipientEmail: string
  recipientName: string
  kind: EmailKind
  status: DeliveryStatus
  attempts: number
  errorSummary?: string
  sentAt?: string
  createdAt: string
  updatedAt: string
}

export interface EmailListParams {
  eventId: string
  status?: DeliveryStatus
  kind?: EmailKind
}

export interface ResendFailedRequest {
  eventId: string
  kind: EmailKind
}

export interface ResendResult {
  resent: number
  skipped: number
}

// ─── Capability metadata ─────────────────────────────────────────────

export interface EmailCapabilities {
  /** Whether a real email provider is configured (vs. log-only sender). */
  realProvider: boolean
}
