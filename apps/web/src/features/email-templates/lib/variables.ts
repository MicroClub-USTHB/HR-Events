import { TEMPLATE_VARIABLES } from '../types'
import type { TemplateKind, TemplateVariable } from '../types'

// Mirrors the API's check (email.template.render.util.ts), so a mistake shows before saving; the API still decides.

/** Same limits as the API (email.constant.ts). */
export const SUBJECT_MAX = 200
export const BODY_MAX = 10000

const VARIABLE_PATTERN = /\{\{([^{}]*)\}\}/g

/** What each variable becomes in a sent email, for the picker. */
export const VARIABLE_HINTS: Record<TemplateVariable, string> = {
  name: 'The person’s name',
  eventName: 'The event’s name',
  eventDate: 'When the event starts',
  eventLocation: 'Where the event happens',
  personType: 'The person’s type, such as participant',
  teamName: 'The person’s team, if any',
  qrCode: 'The check-in QR code',
}

/** Variables a template of this kind may use; only an acceptance carries the QR code. */
export function allowedVariables(kind: TemplateKind): TemplateVariable[] {
  return TEMPLATE_VARIABLES.filter(
    (name) => name !== 'qrCode' || kind === 'accepted',
  )
}

/** Names written as `{{name}}` in the texts that the kind does not allow, in order of first use. */
export function findUnknownVariables(
  texts: string[],
  kind: TemplateKind,
): string[] {
  const allowed = new Set<string>(allowedVariables(kind))
  const unknown = new Set<string>()
  for (const text of texts) {
    for (const match of text.matchAll(VARIABLE_PATTERN)) {
      const name = (match[1] ?? '').trim()
      if (!allowed.has(name)) {
        unknown.add(name)
      }
    }
  }
  return [...unknown]
}

/** The text with `token` in place of the selection [start, end), and where the caret goes after it. */
export function insertAt(
  text: string,
  start: number,
  end: number,
  token: string,
): { text: string; caret: number } {
  return {
    text: text.slice(0, start) + token + text.slice(end),
    caret: start + token.length,
  }
}
