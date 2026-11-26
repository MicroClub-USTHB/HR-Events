// Fixed locale and time zone: the server render and the browser must print the same text (no hydration
// mismatch), and club events happen in Algiers whatever the viewer's device says.
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Algiers',
})

/** "5 Dec 2026, 10:00" in Algiers time. */
export function formatDateTime(date: Date): string {
  return dateTimeFormat.format(date)
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Algiers',
})

/** "12–13 Dec 2026", or one day when both fall on it ("12 Dec 2026"), in Algiers time. */
export function formatDateRange(start: Date, end: Date): string {
  return dayFormat.formatRange(start, end)
}
