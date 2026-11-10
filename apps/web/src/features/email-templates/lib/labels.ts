import type { PersonTypeOption, TemplateKind } from '../types'

export const KIND_LABELS: Record<TemplateKind, string> = {
  accepted: 'Acceptance',
  waitlisted: 'Waitlist',
  rejected: 'Rejection',
}

export const KIND_DESCRIPTIONS: Record<TemplateKind, string> = {
  accepted:
    'Sent to accepted people. The only email that can carry the check-in QR code.',
  waitlisted: 'Sent to waitlisted people. Never sent to staff.',
  rejected: 'Sent to rejected people. Never sent to staff.',
}

/** "Every person type", the type's name, or a fallback while the list is missing or the type is gone. */
export function personTypeLabel(
  personTypeId: string | null,
  personTypes: readonly PersonTypeOption[] | undefined,
): string {
  if (personTypeId === null) {
    return 'Every person type'
  }
  const type = personTypes?.find(({ id }) => id === personTypeId)
  if (type) {
    return type.name
  }
  return personTypes ? 'Unknown person type' : 'A person type'
}

/** The same, inside a sentence: "every person type" in lower case, a type's own name as written. */
export function personTypePhrase(
  personTypeId: string | null,
  personTypes: readonly PersonTypeOption[] | undefined,
): string {
  return personTypeId === null
    ? 'every person type'
    : personTypeLabel(personTypeId, personTypes)
}
