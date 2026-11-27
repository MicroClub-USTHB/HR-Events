import { describe, expect, it } from 'vitest'
import { toPublicForm } from '@/features/public-form/api/mappers'
import type { PublicFormField } from '@/features/public-form'
import {
  answersSchema,
  emptyAnswers,
  hasFieldErrors,
  toFieldErrors,
} from '@/features/public-form/lib/answers'
import { publicFormDto } from '../../../mocks/public-form'

const form = toPublicForm(publicFormDto)

const validAnswers = {
  discord_id: '123456789012345678',
  name: 'Sara B.',
  email: 'sara@example.com',
  track: 'Web',
  workshops: [],
  phone: '',
  bio: '',
  level: '',
}

const errorsOf = (answers: Record<string, unknown>) => {
  const result = answersSchema(form.fields).safeParse(answers)
  return result.success ? {} : toFieldErrors(result.error)
}

describe('emptyAnswers', () => {
  it('starts every text field empty and every multiple choice with no selection', () => {
    const answers = emptyAnswers(form)

    expect(answers.discord_id).toBe('')
    expect(answers.workshops).toEqual([])
    expect(Object.keys(answers)).toHaveLength(form.fields.length)
  })
})

describe('answersSchema', () => {
  it('accepts the required answers with the optional fields left empty', () => {
    expect(answersSchema(form.fields).safeParse(validAnswers).success).toBe(
      true,
    )
  })

  it('names every missing required field, and only those', () => {
    const errors = errorsOf({
      ...validAnswers,
      discord_id: '',
      name: '   ',
      track: '',
    })

    expect(errors.discord_id).toBe('Discord ID is required.')
    expect(errors.name).toBe('Name is required.')
    expect(errors.track).toBe('Track is required.')
    expect(errors.email).toBeUndefined()
    expect(hasFieldErrors(errors)).toBe(true)
  })

  it('checks the formats the API checks', () => {
    expect(errorsOf({ ...validAnswers, email: 'not-an-email' }).email).toBe(
      'Enter a valid email address.',
    )
    expect(errorsOf({ ...validAnswers, phone: 'call me' }).phone).toBe(
      'Enter a valid phone number.',
    )
    expect(errorsOf({ ...validAnswers, discord_id: '1234' }).discord_id).toBe(
      'Enter a Discord ID of 17 to 20 digits.',
    )
  })

  it('refuses an option the form does not offer', () => {
    expect(errorsOf({ ...validAnswers, track: 'Mobile' }).track).toBe(
      'Choose one of the listed options.',
    )
    expect(
      errorsOf({ ...validAnswers, workshops: ['React', 'Vue'] }).workshops,
    ).toBe('Choose only the listed options.')
  })

  it('keeps the first message per field', () => {
    const errors = errorsOf({
      ...validAnswers,
      name: '',
      email: 'nope',
    })

    expect(Object.keys(errors).sort()).toEqual(['email', 'name'])
  })
})

describe('richer fields', () => {
  const fieldOf = (
    type: PublicFormField['type'],
    overrides: Partial<PublicFormField> = {},
  ): PublicFormField => ({
    id: 'id',
    key: 'answer',
    type,
    label: 'Answer',
    helpText: null,
    required: false,
    options: [],
    settings: null,
    position: 1,
    ...overrides,
  })
  const parse = (field: PublicFormField, value: string) =>
    answersSchema([field]).safeParse({ answer: value })
  const message = (field: PublicFormField, value: string) => {
    const result = parse(field, value)
    return result.success ? undefined : toFieldErrors(result.error).answer
  }

  describe('number', () => {
    const number = fieldOf('number', {
      settings: { min: 1, max: 5, integer: true },
    })

    it('sends a real number, not the typed text', () => {
      const result = parse(number, ' 3 ')
      expect(result.success && result.data.answer).toBe(3)
    })

    it('keeps zero', () => {
      const result = parse(fieldOf('number'), '0')
      expect(result.success && result.data.answer).toBe(0)
    })

    it('sends an empty optional number as empty', () => {
      const result = parse(fieldOf('number'), '')
      expect(result.success && result.data.answer).toBe('')
    })

    it('needs a required number', () => {
      expect(message(fieldOf('number', { required: true }), '')).toBe(
        'Answer is required.',
      )
    })

    it('refuses text, fractions and values outside the bounds', () => {
      expect(message(number, 'abc')).toBe('Enter a number.')
      expect(message(number, '2.5')).toBe('Enter a whole number.')
      expect(message(number, '0')).toBe('Enter at least 1.')
      expect(message(number, '6')).toBe('Enter at most 5.')
    })
  })

  describe('date', () => {
    const date = fieldOf('date', {
      settings: { min: '2026-01-01', max: '2026-12-31' },
    })

    it('accepts a day inside the bounds, sent as typed', () => {
      const result = parse(date, '2026-06-15')
      expect(result.success && result.data.answer).toBe('2026-06-15')
    })

    it('refuses a day outside the bounds', () => {
      expect(message(date, '2025-12-31')).toBe(
        'Choose a day on or after 2026-01-01.',
      )
      expect(message(date, '2027-01-01')).toBe(
        'Choose a day on or before 2026-12-31.',
      )
    })

    it('refuses what is not a day, and needs a required one', () => {
      expect(message(date, '15/06/2026')).toBe('Choose a valid day.')
      expect(message(fieldOf('date', { required: true }), '')).toBe(
        'Answer is required.',
      )
    })
  })

  describe('url', () => {
    const url = fieldOf('url')

    it('accepts web addresses and an empty optional one', () => {
      expect(message(url, 'https://example.com')).toBeUndefined()
      expect(message(url, 'http://example.com')).toBeUndefined()
      expect(message(url, '')).toBeUndefined()
    })

    it('refuses other addresses', () => {
      expect(message(url, 'javascript:alert(1)')).toMatch(/http/)
      expect(message(url, 'example.com')).toMatch(/http/)
    })
  })

  describe('yes_no', () => {
    it('sends a boolean', () => {
      const yesNo = fieldOf('yes_no')
      const yes = parse(yesNo, 'true')
      const no = parse(yesNo, 'false')

      expect(yes.success && yes.data.answer).toBe(true)
      expect(no.success && no.data.answer).toBe(false)
    })

    it('must be ticked when required', () => {
      const required = fieldOf('yes_no', { required: true, label: 'The rules' })

      expect(message(required, 'false')).toBe('The rules must be accepted.')
      expect(message(required, 'true')).toBeUndefined()
    })

    it('starts unticked', () => {
      const answers = emptyAnswers({ ...form, fields: [fieldOf('yes_no')] })
      expect(answers.answer).toBe('false')
    })
  })

  describe('text limits', () => {
    const short = fieldOf('short_text', {
      settings: { minLength: 3, maxLength: 6 },
    })

    it('keeps an answer between the limits', () => {
      expect(message(short, 'abcd')).toBeUndefined()
      expect(message(short, 'ab')).toBe('Use at least 3 characters.')
      expect(message(short, 'abcdefg')).toBe('Keep this under 6 characters.')
    })

    it('does not nag an optional field left empty', () => {
      expect(message(short, '')).toBeUndefined()
    })

    it('never loosens the platform limit', () => {
      const loose = fieldOf('short_text', { settings: { maxLength: 9999 } })
      expect(message(loose, 'a'.repeat(256))).toBe(
        'Keep this under 255 characters.',
      )
    })
  })
})
