import { z } from 'zod'
import type { ZodError } from 'zod'
import type {
  PublicForm,
  PublicFormAnswer,
  PublicFormAnswers,
  PublicFormField,
  PublicFormFieldErrors,
} from '../types'

// Mirrors the API's SubmissionValidatorUtil; the server stays the authority and its 422 replaces these.
export const DISCORD_FIELD_KEY = 'discord_id'
export const SHORT_TEXT_MAX = 255
export const LONG_TEXT_MAX = 2000
export const EMAIL_MAX = 254
export const TEAM_NAME_MAX = 120

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\+?[0-9\s\-().]{6,25}$/
const DISCORD_ID_REGEX = /^[0-9]{17,20}$/

const requiredMessage = (field: PublicFormField) =>
  `${field.label} is required.`

const textSchema = (
  field: PublicFormField,
  max: number,
  format?: { pattern: RegExp; message: string },
) => {
  let schema = z.string().trim().max(max, `Keep this under ${max} characters.`)
  if (field.required) {
    schema = schema.min(1, requiredMessage(field))
  }
  if (format) {
    const { pattern, message } = format
    // An optional field left empty is valid; only a filled value must match.
    return schema.refine(
      (value) => value === '' || pattern.test(value),
      message,
    )
  }
  return schema
}

const choiceSchema = (field: PublicFormField) => {
  let schema = z.string().trim()
  if (field.required) {
    schema = schema.min(1, requiredMessage(field))
  }
  const options = field.options
  return schema.refine(
    (value) => value === '' || options.includes(value),
    'Choose one of the listed options.',
  )
}

const multipleChoiceSchema = (field: PublicFormField) => {
  let schema = z.array(z.string())
  if (field.required) {
    schema = schema.min(1, requiredMessage(field))
  }
  const options = field.options
  return schema.refine(
    (values) => values.every((value) => options.includes(value)),
    'Choose only the listed options.',
  )
}

function answerSchema(field: PublicFormField): z.ZodType<PublicFormAnswer> {
  switch (field.type) {
    case 'short_text':
      return textSchema(
        field,
        SHORT_TEXT_MAX,
        field.key === DISCORD_FIELD_KEY
          ? {
              pattern: DISCORD_ID_REGEX,
              message: 'Enter a Discord ID of 17 to 20 digits.',
            }
          : undefined,
      )
    case 'long_text':
      return textSchema(field, LONG_TEXT_MAX)
    case 'email':
      return textSchema(field, EMAIL_MAX, {
        pattern: EMAIL_REGEX,
        message: 'Enter a valid email address.',
      })
    case 'phone':
      return textSchema(field, 25, {
        pattern: PHONE_REGEX,
        message: 'Enter a valid phone number.',
      })
    case 'single_choice':
    case 'dropdown':
      return choiceSchema(field)
    case 'multiple_choice':
      return multipleChoiceSchema(field)
    // An existing team's name or a new one: the API joins or creates it when the answers are pulled.
    case 'team':
      return textSchema(field, TEAM_NAME_MAX)
    case 'file':
      // The API refuses file fields on a public form; a stored definition that still has one is caught there.
      return z.string()
  }
}

export function answersSchema(fields: PublicFormField[]) {
  const shape: Record<string, z.ZodType<PublicFormAnswer>> = {}
  for (const field of fields) {
    shape[field.key] = answerSchema(field)
  }
  return z.object(shape)
}

export function emptyAnswers(form: PublicForm): PublicFormAnswers {
  const answers: PublicFormAnswers = {}
  for (const field of form.fields) {
    answers[field.key] = field.type === 'multiple_choice' ? [] : ''
  }
  return answers
}

export function toFieldErrors(error: ZodError): PublicFormFieldErrors {
  const fields: PublicFormFieldErrors = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string') {
      fields[key] ??= issue.message
    }
  }
  return fields
}

export const hasFieldErrors = (errors: PublicFormFieldErrors) =>
  Object.keys(errors).length > 0
