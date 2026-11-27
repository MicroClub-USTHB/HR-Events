import type { FormFieldType, FormPurpose, FormStatus } from '../types'

export const PURPOSE_LABELS: Record<FormPurpose, string> = {
  registration: 'Registration',
  other: 'Other (feedback, survey…)',
}

export const STATUS_LABELS: Record<FormStatus, string> = {
  draft: 'Draft',
  open: 'Open',
  closed: 'Closed',
}

// In the order the field picker lists them; `file` stays last and disabled (scope S7).
export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  short_text: 'Short text',
  long_text: 'Long text',
  single_choice: 'Single choice',
  multiple_choice: 'Multiple choice',
  dropdown: 'Dropdown',
  email: 'Email',
  phone: 'Phone',
  team: 'Team (join or create)',
  number: 'Number',
  date: 'Date',
  url: 'Web link',
  yes_no: 'Yes / no',
  file: 'File upload',
}

export const FIELD_TYPES = Object.keys(FIELD_TYPE_LABELS) as FormFieldType[]

/** Not offered until MCID can receive files (scope S7, spec F3). */
export const DISABLED_FIELD_TYPES: readonly FormFieldType[] = ['file']
