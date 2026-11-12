// Fixed locale and time zone, like the events feature: the server render and the browser print the same
// text, and arrivals are read in Algiers time whatever the device says.
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeStyle: 'short',
  timeZone: 'Africa/Algiers',
})

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Algiers',
})

/** "08:41": the arrival time on the scan screen (the event is today). */
export function formatTime(date: Date): string {
  return timeFormat.format(date)
}

/** "5 Dec 2026, 08:41": times in the attendance list. */
export function formatDateTime(date: Date): string {
  return dateTimeFormat.format(date)
}

/** A person type slug as a label: `participant` -> "Participant", `jury_member` -> "Jury member". */
export function formatPersonType(slug: string): string {
  const words = slug.replaceAll(/[_-]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
