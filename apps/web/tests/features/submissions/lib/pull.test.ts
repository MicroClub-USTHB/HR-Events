import { describe, expect, it } from 'vitest'
import { formatPullResult } from '@/features/submissions/lib/pull'
import type { SubmissionPullResult } from '@/features/submissions/types'

const result = (
  newSubmissions: number,
  skipped = 0,
  unlinked = 0,
): SubmissionPullResult => ({
  formId: '5e0a1b2c-0000-4000-8000-000000000001',
  newSubmissions,
  skipped,
  unlinked,
  lastPulledAt: new Date('2026-11-20T10:15:00.000Z'),
})

describe('formatPullResult', () => {
  it('counts no new submission', () => {
    expect(formatPullResult('Pulled', result(0))).toBe(
      'Pulled 0 new submissions.',
    )
  })

  it('uses the singular for one new submission', () => {
    expect(formatPullResult('Pulled', result(1))).toBe(
      'Pulled 1 new submission.',
    )
  })

  it('adds the skipped rows and the unlinked submissions that are not zero', () => {
    expect(formatPullResult('Pulled', result(12, 3, 1))).toBe(
      'Pulled 12 new submissions. 3 rows already stored. 1 submission stored but not linked to a person.',
    )
  })

  it('words an import with its own verb', () => {
    expect(formatPullResult('Imported', result(2))).toBe(
      'Imported 2 new submissions.',
    )
  })
})
