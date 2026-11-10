import { describe, expect, it } from 'vitest'
import { templateTextSchema } from '@/features/email-templates/lib/template-form'

const messages = (input: { subject: string; body: string }) => {
  const result = templateTextSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('templateTextSchema', () => {
  it('trims and accepts a subject and a body', () => {
    expect(
      templateTextSchema.parse({ subject: ' Hi ', body: ' Text\n' }),
    ).toEqual({ subject: 'Hi', body: 'Text' })
  })

  it('refuses empty, multi-line and too long texts', () => {
    expect(messages({ subject: ' ', body: '' })).toEqual([
      'Write a subject.',
      'Write the email.',
    ])
    expect(messages({ subject: 'a\nb', body: 'x' })).toEqual([
      'The subject must be one line.',
    ])
    expect(
      messages({ subject: 'a'.repeat(201), body: 'x'.repeat(10001) }),
    ).toEqual([
      'The subject can be at most 200 characters.',
      'The email can be at most 10000 characters.',
    ])
  })
})
