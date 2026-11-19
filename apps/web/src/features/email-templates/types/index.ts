import {
  EMAIL_SEND_STATUSES,
  EMAIL_TEMPLATE_KINDS,
  EMAIL_TEMPLATE_VARIABLES,
} from '@hr-event/contracts'
import type { EventPermission } from '@hr-event/contracts'

// UI shapes of the email templates (scope S14). The wire shapes (EmailTemplateDto, ...) live in @hr-event/contracts.

/** Any one of these reads templates (the API's list guard); writing needs events.create. */
export const TEMPLATE_READ_PERMISSIONS = [
  'events.create',
  'events.email.send',
] as const satisfies readonly EventPermission[]

/** The emails HR sends by hand, in display order. */
export const TEMPLATE_KINDS = EMAIL_TEMPLATE_KINDS
export type TemplateKind = (typeof TEMPLATE_KINDS)[number]

/** The only `{{variables}}` a template may use; `qrCode` only in an acceptance. */
export const TEMPLATE_VARIABLES = EMAIL_TEMPLATE_VARIABLES
export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number]

export interface EmailTemplate {
  id: string
  /** null for a shared default */
  eventId: string | null
  /** null when it applies to every person type */
  personTypeId: string | null
  kind: TemplateKind
  subject: string
  /** Plain text with line breaks and `{{variables}}`. */
  body: string
  /** Discord ID of the last member who saved it. */
  updatedBy: string
}

/** Where a template applies: the shared defaults or one event, and every person type or one. */
export interface TemplateScope {
  eventId: string | null
  personTypeId: string | null
  kind: TemplateKind
}

export interface TemplateText {
  subject: string
  body: string
}

/** A rendered template: the subject, and the body as plain-text lines (the API's HTML is never injected). */
export interface TemplatePreview {
  subject: string
  lines: string[]
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
export interface EmailTemplateError {
  message: string
  fields: Partial<Record<string, string>>
}

/** A person type as the editor needs it; the route hands the list in (route-level composition). */
export interface PersonTypeOption {
  id: string
  name: string
  /** Still named on its templates, but never offered for a new one. */
  archived: boolean
}

/** What the editor opens on: a new template (with the person-type scopes still free), or an existing one. */
export type EditorTarget =
  | {
      mode: 'create'
      eventId: string | null
      kind: TemplateKind
      /** The free scopes, in display order; null is "every person type". Never empty. */
      choices: (string | null)[]
      /** Starting text for a person-type choice, such as the text an event override replaces. */
      initialFor?: (personTypeId: string | null) => TemplateText | undefined
    }
  | { mode: 'edit' | 'view'; template: EmailTemplate }

// UI shapes of the email sends (S14). The wire shapes (EmailDeliveryDto, ...) live in @hr-event/contracts.

/** Previewing, sending, listing and resending all need this one permission (the API's guard). */
export const SEND_PERMISSION = 'events.email.send' satisfies EventPermission

/** A delivery's life: queued, being handed to the sender, delivered, or out of attempts. */
export const SEND_STATUSES = EMAIL_SEND_STATUSES
export type SendStatus = (typeof SEND_STATUSES)[number]

/** One recipient's delivery of one email kind. Name and email are snapshots taken when it was queued. */
export interface EmailDelivery {
  id: string
  eventPersonId: string
  kind: TemplateKind
  status: SendStatus
  attempts: number
  recipientName: string
  recipientEmail: string
  /** Why the last attempt failed, without the message itself. */
  errorSummary: string | null
  /** null until the sender accepts it. */
  sentAt: Date | null
  createdAt: Date
}

/** What HR checks before sending: how many people get the email, and how it reads for one of them. */
export interface SendPreview {
  recipientCount: number
  sample: TemplatePreview
}

/** The outcome of a send: queued now, skipped because already sent, and staff left out of a waitlist or rejection. */
export interface SendOutcome {
  queued: number
  alreadySent: number
  skippedStaff: number
}

/** The outcome of resending every failure of a kind. */
export interface ResendOutcome {
  resent: number
}

/** What a send targets: the people of one workflow, at the stage matching the email kind. */
export interface SendTarget {
  eventId: string
  workflowId: string
  kind: TemplateKind
}

/** A workflow as the composer offers it; the route hands the event's workflows in (route-level composition). */
export interface SendWorkflowOption {
  id: string
  name: string
}

/** The deliveries on screen: one email kind, optionally one status, one page. Kept in the URL by the route. */
export interface DeliveryFilters {
  kind: TemplateKind
  status?: SendStatus
  page: number
}

/** Per status, how many deliveries of an event and kind there are. */
export type DeliveryCounts = Record<SendStatus, number>
