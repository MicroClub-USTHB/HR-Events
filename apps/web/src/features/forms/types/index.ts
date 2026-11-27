// UI shapes of an event's forms and their fields (scope S7).
// The wire shapes (FormDto, FormDetailDto, FormFieldDto) live in @hr-event/contracts.
import type {
  FormFieldSettings,
  FormFieldType,
  FormPurpose,
  FormStatus,
} from '@hr-event/contracts'

export type { FormFieldSettings, FormFieldType, FormPurpose, FormStatus }

export interface EventForm {
  id: string
  eventId: string
  /** Required for a registration form before it opens; optional for the other purposes. */
  workflowId: string | null
  purpose: FormPurpose
  name: string
  description: string | null
  /** The public link's last segment. */
  slug: string
  status: FormStatus
  webhookLinked: boolean
  archived: boolean
  /**
   * Once a form has been opened its schema is registered on the MCID webhook: fields, workflow and slug
   * are locked for good, even after closing (a closed form can be reopened).
   */
  schemaLocked: boolean
  createdAt: Date
  updatedAt: Date
}

export interface FormField {
  id: string
  formId: string
  /** Machine name sent to MCID; fixed once the field exists. */
  key: string
  /** Fixed once the field exists. */
  type: FormFieldType
  label: string
  helpText: string | null
  required: boolean
  /** The choices of a choice field; empty for the other types. */
  options: string[]
  /** Length limits, number or date bounds; null when the field has none. */
  settings: FormFieldSettings | null
  position: number
  /** The platform's `discord_id` field: present on every form, never deleted. */
  reserved: boolean
}

export interface EventFormDetail extends EventForm {
  /** In display order. */
  fields: FormField[]
}

/** A workflow a form can target. The route passes them in from the workflows feature (no cross-feature import). */
export interface FormWorkflowOption {
  id: string
  name: string
  /** Only participants can be in a team, so only their registration forms offer a team field. */
  forParticipants?: boolean
}

export interface FormInput {
  purpose: FormPurpose
  name: string
  slug: string
  /** Empty means no description. */
  description: string
  /** Empty means no workflow (only allowed for a non-registration form). */
  workflowId: string
}

/** What can still change on an existing form: the purpose never does. */
export type FormSettingsInput = Omit<FormInput, 'purpose'>

export interface FormFieldInput {
  key: string
  type: FormFieldType
  label: string
  /** Empty means no help text. */
  helpText: string
  required: boolean
  /** Only sent for choice fields. */
  options: string[]
  /** The constraints of the field; empty means none. */
  settings: FormFieldSettings | null
}

/** What can still change on an existing field: its key and type never do. */
export type FormFieldUpdateInput = Omit<FormFieldInput, 'key' | 'type'>

export interface LinkWebhookInput {
  webhookId: string
  signingSecret: string
}

// A failed call put into words: `message` for an alert, `fields` for messages under form fields (by field name).
// `unavailable` is true when MCID cannot create webhooks yet (link one by hand instead).
export interface FormError {
  message: string
  fields: Partial<Record<string, string>>
  unavailable: boolean
}
