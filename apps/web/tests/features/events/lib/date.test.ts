import { describe, expect, it } from 'vitest'
import {
  fromDateTimeInputValue,
  toDateTimeInputValue,
} from '@/features/events/lib/date'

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
