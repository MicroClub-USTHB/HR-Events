import { z } from 'zod'
import { EnumFormStatusCodeError } from '@hr-event/contracts'
import type {
  CreateFormDto,
  CreateFormFieldDto,
  FormDetailDto,
  FormDto,
  FormFieldDto,
  FormFieldSettings,
  LinkWebhookDto,
  UpdateFormDto,
  UpdateFormFieldDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  EventForm,
  EventFormDetail,
  FormError,
  FormField,
  FormFieldInput,
  FormFieldType,
  FormFieldUpdateInput,
  FormInput,
  FormSettingsInput,
  LinkWebhookInput,
} from '../types'

// The platform's own field (the API's FormReservedDiscordFieldKey).
export const DISCORD_FIELD_KEY = 'discord_id'

// The types whose answers are picked from `options`.
const CHOICE_TYPES: readonly FormFieldType[] = [
  'single_choice',
  'multiple_choice',
  'dropdown',
]

export const isChoiceType = (type: FormFieldType) => CHOICE_TYPES.includes(type)

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toEventForm(dto: FormDto): EventForm {
  return {
    id: dto.id,
    eventId: dto.eventId,
    workflowId: dto.workflowId,
    purpose: dto.purpose,
    name: dto.name,
    description: dto.description,
    slug: dto.slug,
    status: dto.status,
    webhookLinked: dto.webhookLinked,
    archived: dto.archivedAt !== null,
    schemaLocked: dto.status !== 'draft',
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  }
}

export function toFormField(dto: FormFieldDto): FormField {
  return {
    id: dto.id,
    formId: dto.formId,
    key: dto.key,
    type: dto.type,
    label: dto.label,
    helpText: dto.helpText,
    required: dto.required,
    options: dto.options ? [...dto.options] : [],
    settings: dto.settings ? { ...dto.settings } : null,
    position: dto.position,
    reserved: dto.key === DISCORD_FIELD_KEY,
  }
}

// The API keeps positions dense, but the order is never left to the array it happened to send.
export function toEventFormDetail(dto: FormDetailDto): EventFormDetail {
  return {
    ...toEventForm(dto),
    fields: dto.fields.map(toFormField).sort((a, b) => a.position - b.position),
  }
}

const blankToNull = (value: string) => {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function toCreateFormDto(
  eventId: string,
  input: FormInput,
): CreateFormDto {
  return {
    eventId,
    purpose: input.purpose,
    name: input.name.trim(),
    slug: input.slug.trim(),
    description: blankToNull(input.description),
    workflowId: blankToNull(input.workflowId),
  }
}

// Only what changed is sent, so saving the name of an opened form never touches its locked slug or workflow.
export function toUpdateFormDto(
  form: EventForm,
  input: FormSettingsInput,
): UpdateFormDto {
  const dto: UpdateFormDto = {}
  const name = input.name.trim()
  if (name !== form.name) {
    dto.name = name
  }
  const description = blankToNull(input.description)
  if (description !== form.description) {
    dto.description = description
  }
  const slug = input.slug.trim()
  if (slug !== form.slug) {
    dto.slug = slug
  }
  const workflowId = blankToNull(input.workflowId)
  if (workflowId !== form.workflowId) {
    dto.workflowId = workflowId
  }
  return dto
}

// Choice fields carry their trimmed, non-empty options; the other types carry none.
const toOptions = (type: FormFieldType, options: string[]) =>
  isChoiceType(type)
    ? options.map((option) => option.trim()).filter((option) => option !== '')
    : null

// A constraint left empty is no constraint: undefined and NaN keys are dropped, and no keys at all means none.
export function toSettings(
  settings: FormFieldSettings | null | undefined,
): FormFieldSettings | null {
  if (!settings) {
    return null
  }
  const kept = Object.fromEntries(
    Object.entries(settings).filter(
      ([, value]) =>
        value !== undefined &&
        value !== '' &&
        !(typeof value === 'number' && Number.isNaN(value)),
    ),
  ) as FormFieldSettings
  return Object.keys(kept).length > 0 ? kept : null
}

const sameSettings = (
  a: FormFieldSettings | null,
  b: FormFieldSettings | null,
) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {})

export function toCreateFormFieldDto(
  formId: string,
  input: FormFieldInput,
): CreateFormFieldDto {
  return {
    formId,
    key: input.key.trim(),
    type: input.type,
    label: input.label.trim(),
    helpText: blankToNull(input.helpText),
    required: input.required,
    options: toOptions(input.type, input.options),
    ...(toSettings(input.settings)
      ? { settings: toSettings(input.settings) }
      : {}),
  }
}

// Options and `required` are sent only when they changed: on an opened form the API refuses any options key
// and making a field required (relaxing it to optional, or editing the label, stays allowed).
export function toUpdateFormFieldDto(
  field: FormField,
  input: FormFieldUpdateInput,
): UpdateFormFieldDto {
  const dto: UpdateFormFieldDto = {
    label: input.label.trim(),
    helpText: blankToNull(input.helpText),
  }
  if (input.required !== field.required) {
    dto.required = input.required
  }
  const options = toOptions(field.type, input.options)
  if (
    options !== null &&
    (options.length !== field.options.length ||
      options.some((option, index) => option !== field.options[index]))
  ) {
    dto.options = options
  }
  // Constraints are sent only when they changed: on an opened form the API refuses them.
  const settings = toSettings(input.settings)
  if (!sameSettings(settings, field.settings)) {
    dto.settings = settings
  }
  return dto
}

export const toLinkWebhookDto = (input: LinkWebhookInput): LinkWebhookDto => ({
  webhookId: input.webhookId.trim(),
  // A secret is used exactly as pasted, apart from stray whitespace around it.
  signingSecret: input.signingSecret.trim(),
})

// A field key MCID accepts, made from a label: lowercase letters, digits and underscores, not starting with a digit.
export function toFieldKey(label: string): string {
  const key = label
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50)
  if (key === '') {
    return ''
  }
  return /^[0-9]/.test(key) ? `f_${key}`.slice(0, 50) : key
}

// A slug made from a form name: lowercase letters, digits and single dashes, at most MCID's 64 characters.
export function toSlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/, '')
}

// The API's error body: a 5-digit statusCode, a message, and per-field errors when the input is invalid.
const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  message: z.string().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

interface FormErrorText {
  message: string
  field?: string
  /** The API's own message says which check failed (an invalid field set, a form not ready to open). */
  useApiMessage?: boolean
}

// Matched by statusCode, not HTTP status: several share 409 and 404.
const FORM_ERRORS: Partial<Record<number, FormErrorText>> = {
  [EnumFormStatusCodeError.notFound]: {
    message: 'This form no longer exists.',
  },
  [EnumFormStatusCodeError.fieldNotFound]: {
    message: 'This field no longer exists. Reload the form.',
  },
  [EnumFormStatusCodeError.slugTaken]: {
    message: 'Another form already uses this link.',
    field: 'slug',
  },
  [EnumFormStatusCodeError.workflowRequired]: {
    message: 'A registration form needs a workflow.',
    field: 'workflowId',
  },
  [EnumFormStatusCodeError.archived]: {
    message: 'This form is archived and can no longer change.',
  },
  [EnumFormStatusCodeError.webhookNotLinked]: {
    message: 'Link the form’s MCID webhook before opening it.',
  },
  [EnumFormStatusCodeError.fieldTypeDisabled]: {
    message:
      'File upload is not available until Micro Club ID can receive files.',
    field: 'type',
  },
  [EnumFormStatusCodeError.invalidFieldSet]: {
    message: 'These fields cannot be saved.',
    useApiMessage: true,
  },
  [EnumFormStatusCodeError.notReadyToOpen]: {
    message: 'The form is not ready to open.',
    useApiMessage: true,
  },
  [EnumFormStatusCodeError.invalidStatusTransition]: {
    message: 'Only an open form can be closed.',
  },
  [EnumFormStatusCodeError.fieldReorderInvalid]: {
    message: 'The fields changed meanwhile. Reload the form and try again.',
  },
  [EnumFormStatusCodeError.schemaLocked]: {
    message:
      'This form has been opened: its fields and workflow are registered on the MCID webhook and can no longer change that way.',
  },
  [EnumFormStatusCodeError.workflowEventMismatch]: {
    message: 'This workflow belongs to another event.',
    field: 'workflowId',
  },
  [EnumFormStatusCodeError.slugLocked]: {
    message: 'The link of a form that has been opened can no longer change.',
    field: 'slug',
  },
  [EnumFormStatusCodeError.webhookSyncUnavailable]: {
    message:
      'Micro Club ID cannot create webhooks yet. Ask an admin to create one, then link it with its id and secret.',
    useApiMessage: true,
  },
}

const FALLBACK = 'Something went wrong. Try again.'

const failure = (
  message: string,
  extra: Partial<Omit<FormError, 'message'>> = {},
): FormError => ({ message, fields: {}, unavailable: false, ...extra })

export function toFormError(error: unknown): FormError {
  if (!(error instanceof ApiError)) {
    return failure(FALLBACK)
  }
  if (error.status === 0) {
    return failure(
      'The server cannot be reached. Check your connection, then retry.',
    )
  }
  if (error.status === 403) {
    return failure('You do not have permission to do this.')
  }

  const body = errorBodySchema.safeParse(error.body)
  const parsed = body.success ? body.data : {}
  const known =
    parsed.statusCode === undefined ? undefined : FORM_ERRORS[parsed.statusCode]
  if (known) {
    const message =
      known.useApiMessage && parsed.message ? parsed.message : known.message
    return failure(message, {
      fields: known.field ? { [known.field]: message } : {},
      unavailable:
        parsed.statusCode === EnumFormStatusCodeError.webhookSyncUnavailable,
    })
  }

  const fieldErrors = parsed.errors ?? []
  if (
    (error.status === 400 || error.status === 422) &&
    fieldErrors.length > 0
  ) {
    const fields: Partial<Record<string, string>> = {}
    // The first message per field is the one shown.
    for (const { path, message } of fieldErrors) {
      fields[path] ??= message
    }
    return failure('Check the highlighted fields.', { fields })
  }

  if (error.status >= 500) {
    return failure(
      'The server or Micro Club ID did not answer. Try again in a moment.',
    )
  }

  return failure(FALLBACK)
}
