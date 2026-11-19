import { describe, expect, it } from 'vitest'
import {
  countOf,
  formatDateTime,
  toDeliveryProgress,
} from '@/features/email-templates/lib/deliveries'

describe('toDeliveryProgress', () => {
  it('is in flight while some are queued or being sent', () => {
    expect(
      toDeliveryProgress({ pending: 3, sending: 1, sent: 4, failed: 0 }),
    ).toEqual({ total: 8, done: 4, inFlight: true, partialFailure: false })
  })

  it('reports a partial failure once everything is done', () => {
    expect(
      toDeliveryProgress({ pending: 0, sending: 0, sent: 45, failed: 3 }),
    ).toEqual({ total: 48, done: 48, inFlight: false, partialFailure: true })
  })

  it('is no partial failure when nothing or everything failed', () => {
    expect(
      toDeliveryProgress({ pending: 0, sending: 0, sent: 0, failed: 2 })
        .partialFailure,
    ).toBe(false)
    expect(
      toDeliveryProgress({ pending: 0, sending: 0, sent: 5, failed: 0 })
        .partialFailure,
    ).toBe(false)
    expect(
      toDeliveryProgress({ pending: 1, sending: 0, sent: 5, failed: 2 })
        .partialFailure,
    ).toBe(false)
  })
})

describe('formatting', () => {
  it('counts in the singular and the plural', () => {
    expect(countOf(1, 'email', 'emails')).toBe('1 email')
    expect(countOf(0, 'email', 'emails')).toBe('0 emails')
  })

  it('prints a send time in Algiers time', () => {
    expect(formatDateTime(new Date('2026-12-01T09:30:00.000Z'))).toBe(
      '1 Dec 2026, 10:30',
    )
  })
})
