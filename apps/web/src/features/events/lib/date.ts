// Fixed locale and time zone: the server render and the browser must print the same text (no hydration
// mismatch), and club events happen in Algiers whatever the viewer's device says.
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Algiers',
})

export function formatDateTime(date: Date): string {
  return dateTimeFormat.format(date)
}

// Algiers keeps UTC+1 all year (no daylight saving since 1981), so a fixed offset is exact.
const ALGIERS_OFFSET_MS = 60 * 60 * 1000
const DATE_TIME_INPUT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/

/** The value of a `datetime-local` input ("2026-11-01T10:00") showing this instant in Algiers time. */
export function toDateTimeInputValue(date: Date): string {
  return new Date(date.getTime() + ALGIERS_OFFSET_MS).toISOString().slice(0, 16)
}

/** Reads a `datetime-local` value as Algiers time; null when it is empty or not a real date. */
export function fromDateTimeInputValue(value: string): Date | null {
  if (!DATE_TIME_INPUT.test(value)) {
    return null
  }
  const date = new Date(`${value}:00+01:00`)
  return Number.isNaN(date.getTime()) ? null : date
}
