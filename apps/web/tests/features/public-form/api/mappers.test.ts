import { describe, expect, it } from 'vitest'
import {
  toFieldErrors,
  toPublicForm,
  toPublicFormFailure,
  toSubmitAnswersDto,
} from '@/features/public-form/api/mappers'
import { ApiError } from '@/shared/types'
import { publicFormDto } from '../../../mocks/public-form'

describe('toPublicForm', () => {
  it('sorts the fields by position and keeps their labels and options', () => {
    const form = toPublicForm(publicFormDto)

    expect(form.fields.map((field) => field.key)).toEqual([
      'discord_id',
      'name',
      'email',
      'track',
      'workshops',
      'phone',
      'bio',
      'level',
    ])
    expect(form.fields[3].options).toEqual(['Web', 'AI'])
    expect(form.fields[0].helpText).toBe(
      'Your Discord snowflake, 17 to 20 digits.',
    )
  })

  it('turns an absent options list into an empty one, so the UI never renders null', () => {
    const form = toPublicForm({
      ...publicFormDto,
      fields: [{ ...publicFormDto.fields[0], options: null }],
    })

    expect(form.fields[0].options).toEqual([])
  })
})

describe('toSubmitAnswersDto', () => {
  it('trims text answers and copies option arrays', () => {
    const dto = toSubmitAnswersDto({
      name: '  Sara B.  ',
      workshops: ['React'],
      email: '',
    })

    expect(dto).toEqual({
      answers: {
        name: 'Sara B.',
        workshops: ['React'],
        email: '',
      },
    })
  })
})

describe('toFieldErrors', () => {
  it('reads the submission validation errors and keeps the first message per field', () => {
    const error = new ApiError(422, 'Registration form validation failed', {
      statusCode: 51501,
      metadata: {
        errors: [
          { field: 'email', message: 'Must be a valid email address' },
          { field: 'email', message: 'Second message' },
          { field: 'name', message: 'Name is taken' },
        ],
      },
    })

    expect(toFieldErrors(error)).toEqual({
      email: 'Must be a valid email address',
      name: 'Name is taken',
    })
  })

  it('reads request-schema errors and drops the answers prefix', () => {
    const error = new ApiError(422, 'Invalid request', {
      errors: [{ path: 'answers.email', message: 'Invalid email' }],
    })

    expect(toFieldErrors(error)).toEqual({ email: 'Invalid email' })
  })

  it('answers no field for a failure that is not an API error', () => {
    expect(toFieldErrors(new Error('boom'))).toEqual({})
  })
})

describe('toPublicFormFailure', () => {
  it('maps an unknown or malformed link to not-found', () => {
    expect(toPublicFormFailure(new ApiError(404, 'Form not found')).kind).toBe(
      'not-found',
    )
    expect(toPublicFormFailure(new ApiError(400, 'Invalid slug')).kind).toBe(
      'not-found',
    )
  })

  it('keeps a 400 while sending answers a generic failure, not an unknown link', () => {
    const failure = toPublicFormFailure(
      new ApiError(400, 'Invalid body'),
      'Your answers were not sent.',
      false,
    )

    expect(failure).toEqual({
      kind: 'error',
      message: 'Your answers were not sent.',
    })
  })

  it('maps a closed form to its own page', () => {
    const failure = toPublicFormFailure(new ApiError(410, 'Form is closed'))

    expect(failure.kind).toBe('closed')
    expect(failure.message).toBe('This form is no longer accepting answers.')
  })

  it('maps the rate limit to a retryable page', () => {
    expect(
      toPublicFormFailure(new ApiError(429, 'Too many requests')).kind,
    ).toBe('rate-limited')
  })

  it('maps an unreachable server and a server fault to the generic error', () => {
    expect(toPublicFormFailure(new ApiError(0, 'Network Error')).message).toBe(
      'The server cannot be reached. Check your connection, then retry.',
    )
    expect(toPublicFormFailure(new ApiError(503, 'Unavailable')).kind).toBe(
      'error',
    )
  })

  it('uses the caller wording for a failure that carries none', () => {
    expect(
      toPublicFormFailure(
        new ApiError(409, 'Conflict'),
        'Your answers were not sent.',
      ).message,
    ).toBe('Your answers were not sent.')
  })
})
