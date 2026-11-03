import { describe, expect, it } from 'vitest'
import {
  formatDateTime,
  fromDateTimeInputValue,
  toDateTimeInputValue,
} from '@/features/events/lib/date'

describe('formatDateTime', () => {
  it('prints the date and time in Algiers time (UTC+1)', () => {
    expect(formatDateTime(new Date('2026-12-05T09:00:00.000Z'))).toBe(
      '5 Dec 2026, 10:00',
    )
  })

  it('does not depend on the time zone of the machine', () => {
    // 23:30 UTC is already the next day in Algiers.
    expect(formatDateTime(new Date('2026-12-31T23:30:00.000Z'))).toBe(
      '1 Jan 2027, 00:30',
    )
  })
})

describe('datetime-local values', () => {
  it('shows an instant in Algiers time', () => {
    expect(toDateTimeInputValue(new Date('2026-12-31T23:30:00.000Z'))).toBe(
      '2027-01-01T00:30',
    )
  })

  it('reads a value as Algiers time', () => {
    expect(fromDateTimeInputValue('2027-01-01T00:30')?.toISOString()).toBe(
      '2026-12-31T23:30:00.000Z',
    )
  })

  it('refuses an empty or malformed value', () => {
    expect(fromDateTimeInputValue('')).toBeNull()
    expect(fromDateTimeInputValue('2026-13-01T10:00')).toBeNull()
    expect(fromDateTimeInputValue('tomorrow')).toBeNull()
  })
})
