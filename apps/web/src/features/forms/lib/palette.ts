import { DISCORD_FIELD_KEY, isChoiceType, toFieldKey } from '../api/mappers'
import { FIELD_TYPE_LABELS } from './labels'
import type { FormFieldInput, FormFieldType } from '../types'

// Keys the platform owns (see FormFieldEditor): never handed out to a new field.
const RESERVED_KEYS = [DISCORD_FIELD_KEY, 'client_ref']
const KEY_MAX = 50

/** The palette's groups, in display order. `file` is not offered until MCID can receive files. */
export const PALETTE_GROUPS: { label: string; types: FormFieldType[] }[] = [
  { label: 'Text', types: ['short_text', 'long_text'] },
  { label: 'Contact', types: ['email', 'phone', 'url'] },
  { label: 'Numbers and dates', types: ['number', 'date'] },
  {
    label: 'Choices',
    types: ['single_choice', 'multiple_choice', 'dropdown', 'yes_no'],
  },
  { label: 'People', types: ['team'] },
]

/** A key made from the label that no field of the form (and no platform key) already uses: name, name_2, name_3… */
export function uniqueFieldKey(label: string, taken: string[]): string {
  const base = toFieldKey(label) || 'field'
  const unavailable = new Set([...taken, ...RESERVED_KEYS])
  if (!unavailable.has(base)) {
    return base
  }
  for (let n = 2; ; n += 1) {
    const suffix = `_${n}`
    const key = `${base.slice(0, KEY_MAX - suffix.length)}${suffix}`
    if (!unavailable.has(key)) {
      return key
    }
  }
}

/** A ready field of this type: the type's name as its label, optional, and two options when it is a choice. */
export function newFieldInput(
  type: FormFieldType,
  takenKeys: string[],
): FormFieldInput {
  const label =
    type === 'team' ? 'Team' : FIELD_TYPE_LABELS[type].replace(/ \(.*\)$/, '')
  return {
    type,
    label,
    key: uniqueFieldKey(label, takenKeys),
    helpText: '',
    required: false,
    options: isChoiceType(type) ? ['Option 1', 'Option 2'] : [],
    settings: null,
  }
}
