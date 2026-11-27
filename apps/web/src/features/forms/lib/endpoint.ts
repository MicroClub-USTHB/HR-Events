import { apiUrl } from '@/shared/lib/api-url'
import type { EventFormDetail, FormField } from '../types'

/** Where a form's answers are sent: the platform's own public endpoint, one per form (the "form URL"). */
export function submitUrl(slug: string): string {
  return apiUrl(`/v1/public/submission/submit/${encodeURIComponent(slug)}`)
}

/** Where the form's fields can be read, for a custom page that draws the form itself. */
export function definitionUrl(slug: string): string {
  return apiUrl(`/v1/public/form/get/${encodeURIComponent(slug)}`)
}

// A believable value per field, so the example shows what each answer looks like.
function sampleValue(field: FormField): string | string[] | number | boolean {
  if (field.reserved) {
    return '123456789012345678'
  }
  switch (field.type) {
    case 'email':
      return 'name@example.com'
    case 'phone':
      return '+213555000000'
    case 'team':
      return 'Team Alpha'
    case 'single_choice':
    case 'dropdown':
      return field.options[0] ?? 'option'
    case 'multiple_choice':
      return field.options.slice(0, 1)
    case 'long_text':
      return 'A longer answer.'
    case 'number':
      return field.settings?.min !== undefined ? Number(field.settings.min) : 1
    case 'date':
      return typeof field.settings?.min === 'string'
        ? field.settings.min
        : '2026-06-15'
    case 'url':
      return 'https://example.com'
    case 'yes_no':
      return true
    default:
      return 'A short answer.'
  }
}

/** The body of a submission: the answers keyed by each field's key. */
export function sampleBody(form: Pick<EventFormDetail, 'fields'>) {
  return {
    answers: Object.fromEntries(
      form.fields.map((field) => [field.key, sampleValue(field)]),
    ),
  }
}

export function curlExample(form: Pick<EventFormDetail, 'slug' | 'fields'>) {
  return [
    `curl -X POST '${submitUrl(form.slug)}' \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -d '${JSON.stringify(sampleBody(form))}'`,
  ].join('\n')
}

export function pythonExample(form: Pick<EventFormDetail, 'slug' | 'fields'>) {
  return [
    'import requests',
    '',
    'requests.post(',
    `    '${submitUrl(form.slug)}',`,
    `    json=${JSON.stringify(sampleBody(form), null, 4).replaceAll('\n', '\n    ')},`,
    ')',
  ].join('\n')
}
