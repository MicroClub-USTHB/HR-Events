import type { FormFieldSettings, FormFieldType } from '../types'

// What a field can be limited by, per type: text lengths, number bounds and date bounds. Mirrors the API's rules,
// which stay the authority (the form refuses a mistake before a request, the API refuses it for good).
export const SHORT_TEXT_LIMIT = 255
export const LONG_TEXT_LIMIT = 2000

export type LimitKind = 'text' | 'number' | 'date'

export function limitKind(type: FormFieldType): LimitKind | undefined {
  switch (type) {
    case 'short_text':
    case 'long_text':
      return 'text'
    case 'number':
      return 'number'
    case 'date':
      return 'date'
    default:
      return undefined
  }
}

/** The limit inputs as typed: text, so an empty box means "no limit". */
export interface Limits {
  min: string
  max: string
  minLength: string
  maxLength: string
  integer: boolean
}

export const NO_LIMITS: Limits = {
  min: '',
  max: '',
  minLength: '',
  maxLength: '',
  integer: false,
}

export function limitsFromSettings(settings: FormFieldSettings | null): Limits {
  return {
    min: settings?.min === undefined ? '' : String(settings.min),
    max: settings?.max === undefined ? '' : String(settings.max),
    minLength:
      settings?.minLength === undefined ? '' : String(settings.minLength),
    maxLength:
      settings?.maxLength === undefined ? '' : String(settings.maxLength),
    integer: settings?.integer === true,
  }
}

const isBlank = (value: string) => value.trim() === ''
const isWholeNumber = (value: string) => /^\d+$/.test(value.trim())

/** The settings to send for these limits: only what applies to the type, and only what is filled in. */
export function settingsFromLimits(
  type: FormFieldType,
  limits: Limits,
): FormFieldSettings | null {
  const kind = limitKind(type)
  const settings: FormFieldSettings = {}
  if (kind === 'text') {
    if (!isBlank(limits.minLength)) {
      settings.minLength = Number(limits.minLength)
    }
    if (!isBlank(limits.maxLength)) {
      settings.maxLength = Number(limits.maxLength)
    }
  }
  if (kind === 'number') {
    if (!isBlank(limits.min)) {
      settings.min = Number(limits.min)
    }
    if (!isBlank(limits.max)) {
      settings.max = Number(limits.max)
    }
    if (limits.integer) {
      settings.integer = true
    }
  }
  if (kind === 'date') {
    if (!isBlank(limits.min)) {
      settings.min = limits.min.trim()
    }
    if (!isBlank(limits.max)) {
      settings.max = limits.max.trim()
    }
  }
  return Object.keys(settings).length > 0 ? settings : null
}

/** A message per limit that cannot be right, by the input's name. */
export function limitIssues(
  type: FormFieldType,
  limits: Limits,
): Partial<Record<keyof Limits, string>> {
  const kind = limitKind(type)
  const issues: Partial<Record<keyof Limits, string>> = {}

  if (kind === 'text') {
    const cap = type === 'short_text' ? SHORT_TEXT_LIMIT : LONG_TEXT_LIMIT
    if (!isBlank(limits.minLength) && !isWholeNumber(limits.minLength)) {
      issues.minLength = 'Use a whole number, 0 or more.'
    }
    if (!isBlank(limits.maxLength)) {
      if (!isWholeNumber(limits.maxLength) || Number(limits.maxLength) < 1) {
        issues.maxLength = 'Use a whole number, 1 or more.'
      } else if (Number(limits.maxLength) > cap) {
        issues.maxLength = `The most allowed is ${cap} characters.`
      }
    }
    if (
      !issues.minLength &&
      !issues.maxLength &&
      !isBlank(limits.minLength) &&
      !isBlank(limits.maxLength) &&
      Number(limits.minLength) > Number(limits.maxLength)
    ) {
      issues.minLength = 'The minimum cannot be above the maximum.'
    }
  }

  if (kind === 'number') {
    for (const name of ['min', 'max'] as const) {
      if (!isBlank(limits[name]) && !Number.isFinite(Number(limits[name]))) {
        issues[name] = 'Enter a number.'
      }
    }
    if (
      !issues.min &&
      !issues.max &&
      !isBlank(limits.min) &&
      !isBlank(limits.max) &&
      Number(limits.min) > Number(limits.max)
    ) {
      issues.min = 'The minimum cannot be above the maximum.'
    }
  }

  if (kind === 'date') {
    for (const name of ['min', 'max'] as const) {
      if (!isBlank(limits[name]) && !/^\d{4}-\d{2}-\d{2}$/.test(limits[name])) {
        issues[name] = 'Choose a day.'
      }
    }
    if (
      !issues.min &&
      !issues.max &&
      !isBlank(limits.min) &&
      !isBlank(limits.max) &&
      limits.min > limits.max
    ) {
      issues.min = 'The first day cannot be after the last day.'
    }
  }

  return issues
}
