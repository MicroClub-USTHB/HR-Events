import type { DeliveryCounts, SendStatus } from '../types'

/**
 * True while the API can only write emails to its log. It has one sender, `log`, and refuses to start with any other
 * value of EMAIL_PROVIDER until the provider decision (#2) lands (guides/backend/module-map.md, config-env.md).
 * No endpoint reports the sender, so this mirrors that contract in one place: change it with the provider.
 */
export const LOG_SENDER_ONLY = true

export const STATUS_LABELS: Record<SendStatus, string> = {
  pending: 'Pending',
  sending: 'Sending',
  sent: 'Sent',
  failed: 'Failed',
}

// Fixed locale and time zone, like the other features: the server render and the browser print the same text.
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Algiers',
})

/** "5 Dec 2026, 08:41". */
export function formatDateTime(date: Date): string {
  return dateTimeFormat.format(date)
}

/** "1 email", "3 emails". */
export function countOf(count: number, one: string, other: string): string {
  return `${count} ${count === 1 ? one : other}`
}

export interface DeliveryProgress {
  total: number
  /** Sent or failed: no longer moving. */
  done: number
  /** Some are still queued or being handed to the sender. */
  inFlight: boolean
  /** Every delivery is done and some failed while others went out. */
  partialFailure: boolean
}

export function toDeliveryProgress(counts: DeliveryCounts): DeliveryProgress {
  const total = counts.pending + counts.sending + counts.sent + counts.failed
  const done = counts.sent + counts.failed
  const inFlight = counts.pending + counts.sending > 0
  return {
    total,
    done,
    inFlight,
    partialFailure: !inFlight && counts.failed > 0 && counts.sent > 0,
  }
}
