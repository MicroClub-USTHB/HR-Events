import { describe, expect, it } from 'vitest'
import {
  allowedVariables,
  findUnknownVariables,
  insertAt,
} from '@/features/email-templates/lib/variables'

describe('allowedVariables', () => {
  it('allows the QR code in an acceptance only', () => {
    expect(allowedVariables('accepted')).toContain('qrCode')
    expect(allowedVariables('waitlisted')).not.toContain('qrCode')
    expect(allowedVariables('rejected')).toContain('name')
  })
})

describe('findUnknownVariables', () => {
  it('lists each unknown name once, in order of first use, trimmed', () => {
    expect(
      findUnknownVariables(
        ['{{ foo }} {{name}}', '{{bar}} {{foo}} {{eventName}}'],
        'accepted',
      ),
    ).toEqual(['foo', 'bar'])
  })

  it('flags the QR code outside an acceptance, and an empty name', () => {
    expect(findUnknownVariables(['{{qrCode}} {{}}'], 'rejected')).toEqual([
      'qrCode',
      '',
    ])
  })

  it('finds nothing in plain text', () => {
    expect(findUnknownVariables(['Hello { name }'], 'accepted')).toEqual([])
  })
})

describe('insertAt', () => {
  it('replaces the selection and puts the caret after the token', () => {
    expect(insertAt('Hi there', 3, 8, '{{name}}')).toEqual({
      text: 'Hi {{name}}',
      caret: 11,
    })
    expect(insertAt('', 0, 0, '{{name}}')).toEqual({
      text: '{{name}}',
      caret: 8,
    })
  })
})
