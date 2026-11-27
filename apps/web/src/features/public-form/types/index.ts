// UI shapes of the public registration form (scope S7, S8).
// The wire shapes (PublicFormDto, PublicFormFieldDto) live in @hr-event/contracts.
import type { FormFieldSettings, FormFieldType } from '@hr-event/contracts'

export type { FormFieldSettings, FormFieldType }

export interface PublicFormField {
  id: string
  /** Machine name the API validates the answers against. */
  key: string
  type: FormFieldType
  label: string
  helpText: string | null
  required: boolean
  /** The choices of a choice field; empty for the other types. */
  options: string[]
  /** Length limits, number or date bounds; null when the field has none. */
  settings: FormFieldSettings | null
  position: number
}

export interface PublicForm {
  id: string
  name: string
  description: string | null
  slug: string
  /** In display order. */
  fields: PublicFormField[]
}

/** Text for every type but multiple_choice, which carries the selected options. */
export type PublicFormAnswer = string | string[]

export type PublicFormAnswers = Record<string, PublicFormAnswer>

/** What is sent once the answers pass: a number field sends a number and a yes/no field a boolean. */
export type PublicFormSubmitValue = string | string[] | number | boolean

export type PublicFormSubmitAnswers = Record<string, PublicFormSubmitValue>

/** Messages under the fields, by field key. */
export type PublicFormFieldErrors = Partial<Record<string, string>>

/** Why the form cannot be shown: a closed form is not the same page as an unknown link. */
export type PublicFormFailureKind =
  'not-found' | 'closed' | 'rate-limited' | 'error'

export interface PublicFormFailure {
  kind: PublicFormFailureKind
  message: string
}
