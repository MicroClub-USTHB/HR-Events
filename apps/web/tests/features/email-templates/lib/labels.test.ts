import { describe, expect, it } from 'vitest'
import {
  personTypeLabel,
  personTypePhrase,
} from '@/features/email-templates/lib/labels'

const types = [{ id: 't1', name: 'Speaker', archived: false }]

describe('personTypeLabel', () => {
  it('names every type, a known type, and a missing one', () => {
    expect(personTypeLabel(null, types)).toBe('Every person type')
    expect(personTypeLabel('t1', types)).toBe('Speaker')
    expect(personTypeLabel('gone', types)).toBe('Unknown person type')
    expect(personTypeLabel('t1', undefined)).toBe('A person type')
  })
})

describe('personTypePhrase', () => {
  it('lowers "every person type" only, never a type name', () => {
    expect(personTypePhrase(null, types)).toBe('every person type')
    expect(personTypePhrase('t1', types)).toBe('Speaker')
  })
})
