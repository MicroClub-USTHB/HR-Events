import { z } from 'zod'
import type { ZodError } from 'zod'
import type {
  PublicForm,
  PublicFormAnswer,
  PublicFormAnswers,
  PublicFormField,
  PublicFormFieldErrors,
  PublicFormSubmitValue,
} from '../types'

// Mirrors the API's SubmissionValidatorUtil; the server stays the authority and its 422 replaces these.
export const DISCORD_FIELD_KEY = 'discord_id'
export const SHORT_TEXT_MAX = 255
export const LONG_TEXT_MAX = 2000
export const EMAIL_MAX = 254
export const TEAM_NAME_MAX = 120
export const URL_MAX = 2048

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
  // A limit HR set can tighten the platform's, never loosen it.
  const longest = Math.min(field.settings?.maxLength ?? max, max)
  const shortest = field.settings?.minLength
  let schema = z
    .string()
    .trim()
    .max(longest, `Keep this under ${longest} characters.`)
  if (field.required) {
    schema = schema.min(1, requiredMessage(field))
  }
  // An optional field left empty is valid; only a filled value must meet the limits and the format.
  const filled = schema.refine(
    (value) =>
      shortest === undefined || value === '' || value.length >= shortest,
    `Use at least ${shortest} characters.`,
  )
  if (format) {
    const { pattern, message } = format
    return filled.refine(
      (value) => value === '' || pattern.test(value),
      message,
    )
  }
  return filled
}

const isWebAddress = (value: string) => {
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

const urlSchema = (field: PublicFormField) => {
  let schema = z
    .string()
    .trim()
    .max(URL_MAX, `Keep this under ${URL_MAX} characters.`)
  if (field.required) {
    schema = schema.min(1, requiredMessage(field))
  }
  return schema.refine(
    (value) => value === '' || isWebAddress(value),
    'Enter a web address starting with http:// or https://.',
  )
}

// The box holds text; the answer sent is a number (or empty, for an optional field left blank).
const numberSchema = (field: PublicFormField) => {
  const { min, max, integer } = field.settings ?? {}
  return z
    .string()
    .trim()
    .transform((value, ctx): number | '' => {
      if (value === '') {
        if (field.required) {
          ctx.addIssue({ code: 'custom', message: requiredMessage(field) })
          return z.NEVER
        }
        return ''
      }
      const parsed = Number(value)
      if (!Number.isFinite(parsed)) {
        ctx.addIssue({ code: 'custom', message: 'Enter a number.' })
        return z.NEVER
      }
      if (integer && !Number.isInteger(parsed)) {
        ctx.addIssue({ code: 'custom', message: 'Enter a whole number.' })
        return z.NEVER
      }
      if (typeof min === 'number' && parsed < min) {
        ctx.addIssue({ code: 'custom', message: `Enter at least ${min}.` })
        return z.NEVER
      }
      if (typeof max === 'number' && parsed > max) {
        ctx.addIssue({ code: 'custom', message: `Enter at most ${max}.` })
        return z.NEVER
      }
      return parsed
    })
}

const DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/

// A day as the date box gives it, YYYY-MM-DD, which also compares correctly as text.
const dateSchema = (field: PublicFormField) => {
  const { min, max } = field.settings ?? {}
  let schema = z.string().trim()
  if (field.required) {
    schema = schema.min(1, requiredMessage(field))
  }
  return schema.superRefine((value, ctx) => {
    if (value === '') {
      return
    }
    if (!DAY_REGEX.test(value) || Number.isNaN(Date.parse(value))) {
      ctx.addIssue({ code: 'custom', message: 'Choose a valid day.' })
    } else if (typeof min === 'string' && value < min) {
      ctx.addIssue({
        code: 'custom',
        message: `Choose a day on or after ${min}.`,
      })
    } else if (typeof max === 'string' && value > max) {
      ctx.addIssue({
        code: 'custom',
        message: `Choose a day on or before ${max}.`,
      })
    }
  })
}

// A tick box: its state is the text 'true' or 'false'; the answer sent is a boolean. A required one must be ticked.
const yesNoSchema = (field: PublicFormField) =>
  z.string().transform((value, ctx): boolean => {
    const ticked = value === 'true'
    if (field.required && !ticked) {
      ctx.addIssue({
        code: 'custom',
        message: `${field.label} must be accepted.`,
      })
      return z.NEVER
    }
    return ticked
  })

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

function answerSchema(
  field: PublicFormField,
): z.ZodType<PublicFormSubmitValue, PublicFormAnswer> {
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
    case 'number':
      return numberSchema(field)
    case 'date':
      return dateSchema(field)
    case 'url':
      return urlSchema(field)
    case 'yes_no':
      return yesNoSchema(field)
    case 'file':
      // The API refuses file fields on a public form; a stored definition that still has one is caught there.
      return z.string()
  }
}

export function answersSchema(fields: PublicFormField[]) {
  const shape: Record<
    string,
    z.ZodType<PublicFormSubmitValue, PublicFormAnswer>
  > = {}
  for (const field of fields) {
    shape[field.key] = answerSchema(field)
  }
  return z.object(shape)
}

export function emptyAnswers(form: PublicForm): PublicFormAnswers {
  const answers: PublicFormAnswers = {}
  for (const field of form.fields) {
    answers[field.key] =
      field.type === 'multiple_choice'
        ? []
        : field.type === 'yes_no'
          ? 'false'
          : ''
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
