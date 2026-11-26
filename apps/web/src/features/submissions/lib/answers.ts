// Answer values arrive as free-form JSON (MCID), so every shape has to print as text and never break a layout.

/** The text of one answer value: arrays are listed, objects fall back to JSON, nothing is "—". */
export function formatAnswerValue(value: unknown): string {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => formatAnswerValue(item).trim())
      .filter((item) => item !== '')
      .join(', ')
  }
  try {
    return JSON.stringify(value)
  } catch {
    // A cyclic or unprintable value: better an empty answer than a crash in the drawer.
    return ''
  }
}

/** An answer with no value at all (skipped, or an empty field). */
export const NO_ANSWER = '—'

/** The text shown for one answer; an em dash when the person left it empty. */
export function answerText(value: unknown): string {
  const text = formatAnswerValue(value).trim()
  return text === '' ? NO_ANSWER : text
}
