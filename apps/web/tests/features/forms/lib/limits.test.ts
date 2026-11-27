import { describe, expect, it } from 'vitest'
import {
  NO_LIMITS,
  limitIssues,
  limitKind,
  limitsFromSettings,
  settingsFromLimits,
} from '@/features/forms/lib/limits'

describe('limitKind', () => {
  it('limits texts, numbers and dates only', () => {
    expect(limitKind('short_text')).toBe('text')
    expect(limitKind('long_text')).toBe('text')
    expect(limitKind('number')).toBe('number')
    expect(limitKind('date')).toBe('date')
    expect(limitKind('email')).toBeUndefined()
    expect(limitKind('yes_no')).toBeUndefined()
  })
})

describe('limitsFromSettings', () => {
  it('shows a field with none as empty boxes', () => {
    expect(limitsFromSettings(null)).toEqual(NO_LIMITS)
  })

  it('shows the stored limits as text', () => {
    expect(
      limitsFromSettings({ min: 1, max: 9, integer: true, minLength: 2 }),
    ).toEqual({
      min: '1',
      max: '9',
      minLength: '2',
      maxLength: '',
      integer: true,
    })
  })
})

describe('settingsFromLimits', () => {
  it('sends only the limits that apply to the type', () => {
    const typed = { ...NO_LIMITS, min: '1', maxLength: '20', integer: true }

    expect(settingsFromLimits('number', typed)).toEqual({
      min: 1,
      integer: true,
    })
    expect(settingsFromLimits('short_text', typed)).toEqual({ maxLength: 20 })
    expect(
      settingsFromLimits('date', { ...NO_LIMITS, min: '2026-01-01' }),
    ).toEqual({
      min: '2026-01-01',
    })
    expect(settingsFromLimits('email', typed)).toBeNull()
  })

  it('is null when nothing is filled in', () => {
    expect(settingsFromLimits('number', NO_LIMITS)).toBeNull()
  })

  it('keeps a zero minimum', () => {
    expect(settingsFromLimits('number', { ...NO_LIMITS, min: '0' })).toEqual({
      min: 0,
    })
  })
})

describe('limitIssues', () => {
  it('accepts no limits and sensible limits', () => {
    expect(limitIssues('number', NO_LIMITS)).toEqual({})
    expect(limitIssues('number', { ...NO_LIMITS, min: '1', max: '5' })).toEqual(
      {},
    )
    expect(
      limitIssues('short_text', {
        ...NO_LIMITS,
        minLength: '2',
        maxLength: '40',
      }),
    ).toEqual({})
  })

  it('refuses a minimum above the maximum', () => {
    expect(
      limitIssues('number', { ...NO_LIMITS, min: '9', max: '1' }).min,
    ).toMatch(/cannot be above/)
    expect(
      limitIssues('date', {
        ...NO_LIMITS,
        min: '2026-12-31',
        max: '2026-01-01',
      }).min,
    ).toMatch(/cannot be after/)
    expect(
      limitIssues('long_text', { ...NO_LIMITS, minLength: '9', maxLength: '3' })
        .minLength,
    ).toMatch(/cannot be above/)
  })

  it('refuses what is not a number', () => {
    expect(limitIssues('number', { ...NO_LIMITS, min: 'abc' }).min).toBe(
      'Enter a number.',
    )
    expect(
      limitIssues('short_text', { ...NO_LIMITS, minLength: '-1' }).minLength,
    ).toBeDefined()
    expect(
      limitIssues('short_text', { ...NO_LIMITS, maxLength: '0' }).maxLength,
    ).toBeDefined()
  })

  it('refuses a length above what the platform allows', () => {
    expect(
      limitIssues('short_text', { ...NO_LIMITS, maxLength: '256' }).maxLength,
    ).toMatch(/255/)
    expect(
      limitIssues('long_text', { ...NO_LIMITS, maxLength: '2001' }).maxLength,
    ).toMatch(/2000/)
    expect(
      limitIssues('long_text', { ...NO_LIMITS, maxLength: '2000' }),
    ).toEqual({})
  })

  it('refuses a date that is not a day', () => {
    expect(limitIssues('date', { ...NO_LIMITS, min: '15/06/2026' }).min).toBe(
      'Choose a day.',
    )
  })

  it('ignores limits the type does not have', () => {
    expect(limitIssues('email', { ...NO_LIMITS, min: 'abc' })).toEqual({})
  })
})
