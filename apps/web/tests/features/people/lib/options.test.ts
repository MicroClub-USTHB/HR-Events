import { describe, expect, it } from 'vitest'
import { isParticipantType, optionName } from '@/features/people/lib/options'

const types = [
  { id: 'staff-id', name: 'staff' },
  { id: 'participant-id', name: 'participant' },
  { id: 'jury-id', name: 'jury' },
]

describe('optionName', () => {
  it('reads the name from the list', () => {
    expect(optionName('jury-id', types, false, 'Unknown type')).toBe('jury')
  })

  it('says unknown for an id the list does not have', () => {
    expect(optionName('gone', types, false, 'Unknown type')).toBe(
      'Unknown type',
    )
  })

  it('says loading, or not available, while there is no list', () => {
    expect(optionName('jury-id', undefined, false, 'Unknown type')).toBe(
      'Loading…',
    )
    expect(optionName('jury-id', undefined, true, 'Unknown type')).toBe(
      'Not available',
    )
  })
})

describe('isParticipantType', () => {
  it('is true only for the built-in participant type', () => {
    expect(isParticipantType('participant-id', types)).toBe(true)
    expect(isParticipantType('staff-id', types)).toBe(false)
    expect(isParticipantType('jury-id', types)).toBe(false)
  })

  it('is unknown while the type list is not there', () => {
    expect(isParticipantType('participant-id', undefined)).toBeUndefined()
  })
})
