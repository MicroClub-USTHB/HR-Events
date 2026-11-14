import { describe, expect, it } from 'vitest'
import { toPublicForm } from '@/features/public-form/api/mappers'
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
