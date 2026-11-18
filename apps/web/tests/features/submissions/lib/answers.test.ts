import { describe, expect, it } from 'vitest'
import {
  NO_ANSWER,
  answerText,
  formatAnswerValue,
} from '@/features/submissions/lib/answers'

describe('formatAnswerValue', () => {
  it('prints the shapes MCID sends', () => {
    expect(formatAnswerValue('Sara B.')).toBe('Sara B.')
    expect(formatAnswerValue(42)).toBe('42')
    expect(formatAnswerValue(true)).toBe('true')
    expect(formatAnswerValue(['A', 'B'])).toBe('A, B')
    expect(formatAnswerValue([])).toBe('')
    expect(formatAnswerValue(null)).toBe('')
    expect(formatAnswerValue(undefined)).toBe('')
    expect(formatAnswerValue({ score: 3 })).toBe('{"score":3}')
  })

  it('drops empty items of a list', () => {
    expect(formatAnswerValue(['A', '', null, 'B'])).toBe('A, B')
  })
})

describe('answerText', () => {
  it('shows an em dash when nothing was answered', () => {
    expect(answerText('')).toBe(NO_ANSWER)
    expect(answerText('   ')).toBe(NO_ANSWER)
    expect(answerText(null)).toBe(NO_ANSWER)
  })

  it('keeps the answer text, line breaks included', () => {
    expect(answerText('first line\nsecond line')).toBe(
      'first line\nsecond line',
    )
  })
})
