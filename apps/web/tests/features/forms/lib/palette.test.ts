import { describe, expect, it } from 'vitest'
import {
  PALETTE_GROUPS,
  newFieldInput,
  uniqueFieldKey,
} from '@/features/forms/lib/palette'

describe('uniqueFieldKey', () => {
  it('makes a key from the label', () => {
    expect(uniqueFieldKey('Short text', [])).toBe('short_text')
  })

  it('numbers a key that is taken', () => {
    expect(uniqueFieldKey('Email', ['email'])).toBe('email_2')
    expect(uniqueFieldKey('Email', ['email', 'email_2'])).toBe('email_3')
  })

  it('never hands out a key the platform owns', () => {
    expect(uniqueFieldKey('Discord ID', [])).toBe('discord_id_2')
    expect(uniqueFieldKey('client ref', [])).toBe('client_ref_2')
  })

  it('falls back to a plain key when the label has no usable letters', () => {
    expect(uniqueFieldKey('???', [])).toBe('field')
  })

  it('stays within the key length', () => {
    const key = uniqueFieldKey('a'.repeat(80), ['a'.repeat(50)])
    expect(key.length).toBeLessThanOrEqual(50)
    expect(key.endsWith('_2')).toBe(true)
  })
})

describe('newFieldInput', () => {
  it('starts a text field optional and empty', () => {
    expect(newFieldInput('short_text', [])).toEqual({
      type: 'short_text',
      label: 'Short text',
      key: 'short_text',
      helpText: '',
      required: false,
      options: [],
      settings: null,
    })
  })

  it('starts a choice field with two options to rename', () => {
    expect(newFieldInput('single_choice', []).options).toEqual([
      'Option 1',
      'Option 2',
    ])
  })

  it('names the team field Team, not the long picker label', () => {
    expect(newFieldInput('team', []).label).toBe('Team')
  })
})

describe('PALETTE_GROUPS', () => {
  it('offers every type but file upload, once each', () => {
    const types = PALETTE_GROUPS.flatMap((group) => group.types)
    expect(new Set(types).size).toBe(types.length)
    expect(types).not.toContain('file')
    expect(types).toHaveLength(12)
  })
})
