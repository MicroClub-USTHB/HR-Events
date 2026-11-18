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
