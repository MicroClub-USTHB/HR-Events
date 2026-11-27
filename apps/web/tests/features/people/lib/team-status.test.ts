import { describe, expect, it } from 'vitest'
import {
  STATUS_LABELS,
  countByStatus,
  statusOfKind,
} from '@/features/people/lib/team-status'

describe('statusOfKind', () => {
  it('names the decided stages', () => {
    expect(statusOfKind('accepted')).toBe('accepted')
    expect(statusOfKind('waitlisted')).toBe('waitlisted')
    expect(statusOfKind('rejected')).toBe('rejected')
    expect(statusOfKind('attended')).toBe('attended')
  })

  it('reads every stage not decided yet as in review', () => {
    expect(statusOfKind('intake')).toBe('review')
    expect(statusOfKind('review')).toBe('review')
    expect(statusOfKind('checkpoint')).toBe('review')
  })

  it('reads an unknown stage as in review rather than failing', () => {
    expect(statusOfKind(undefined)).toBe('review')
    expect(statusOfKind('something-new')).toBe('review')
  })
})

describe('countByStatus', () => {
  it('counts each status, in a fixed order, leaving out the empty ones', () => {
    expect(
      countByStatus(['rejected', 'accepted', 'review', 'accepted', 'accepted']),
    ).toEqual([
      { status: 'accepted', count: 3 },
      { status: 'review', count: 1 },
      { status: 'rejected', count: 1 },
    ])
  })

  it('is empty for nobody', () => {
    expect(countByStatus([])).toEqual([])
  })
})

describe('STATUS_LABELS', () => {
  it('has a label for the five statuses', () => {
    expect(Object.keys(STATUS_LABELS)).toHaveLength(5)
  })
})
