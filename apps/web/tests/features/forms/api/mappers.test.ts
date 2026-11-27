import { describe, expect, it } from 'vitest'
import { EnumFormStatusCodeError } from '@hr-event/contracts'
import {
  toCreateFormDto,
  toCreateFormFieldDto,
  toEventForm,
  toEventFormDetail,
  toFieldKey,
  toFormError,
  toLinkWebhookDto,
  toSettings,
  toSlug,
  toUpdateFormDto,
  toUpdateFormFieldDto,
} from '@/features/forms/api/mappers'
import { ApiError } from '@/shared/types'
import { draftFormDto, trackFieldDto } from '../../../mocks/forms'

const apiError = (status: number, body?: unknown) =>
  new ApiError(status, 'Request failed', body)

describe('toEventFormDetail', () => {
  it('keeps every wire field, turns dates into Date and sorts the fields by position', () => {
    const form = toEventFormDetail(draftFormDto)
    expect(form).toMatchObject({
      id: draftFormDto.id,
      eventId: draftFormDto.eventId,
      workflowId: draftFormDto.workflowId,
      purpose: 'registration',
      name: 'Hackathon registration',
      description: 'Register your team',
      slug: 'hackathon-2026',
      status: 'draft',
      webhookLinked: false,
      archived: false,
      schemaLocked: false,
      createdAt: new Date('2026-11-01T09:00:00.000Z'),
      updatedAt: new Date('2026-11-01T09:05:00.000Z'),
    })
    expect(form.fields.map((field) => field.key)).toEqual([
      'discord_id',
      'track',
    ])
    expect(form.fields[0]).toMatchObject({ reserved: true, options: [] })
    expect(form.fields[1]).toMatchObject({
      reserved: false,
      options: ['Web', 'AI'],
      helpText: 'Pick the track you want to compete in.',
    })
  })
})

describe('toEventForm', () => {
  it('locks the schema once the form has been opened, also when closed again', () => {
    expect(toEventForm({ ...draftFormDto, status: 'open' }).schemaLocked).toBe(
      true,
    )
    expect(
      toEventForm({ ...draftFormDto, status: 'closed' }).schemaLocked,
    ).toBe(true)
  })

  it('flags an archived form', () => {
    expect(
      toEventForm({ ...draftFormDto, archivedAt: '2026-11-02T10:00:00.000Z' })
        .archived,
    ).toBe(true)
  })
})

describe('toCreateFormDto', () => {
  it('trims the input and sends blanks as null', () => {
    expect(
      toCreateFormDto('event-1', {
        purpose: 'other',
        name: '  Feedback ',
        slug: ' feedback-2026 ',
        description: '   ',
        workflowId: '',
      }),
    ).toEqual({
      eventId: 'event-1',
      purpose: 'other',
      name: 'Feedback',
      slug: 'feedback-2026',
      description: null,
      workflowId: null,
    })
  })
})

describe('toUpdateFormDto', () => {
  const form = toEventForm(draftFormDto)

  it('sends only what changed', () => {
    expect(
      toUpdateFormDto(form, {
        name: 'Hackathon sign-up',
        slug: 'hackathon-2026',
        description: 'Register your team',
        workflowId: form.workflowId ?? '',
      }),
    ).toEqual({ name: 'Hackathon sign-up' })
  })

  it('sends a cleared description as null', () => {
    expect(
      toUpdateFormDto(form, {
        name: form.name,
        slug: form.slug,
        description: '',
        workflowId: form.workflowId ?? '',
      }),
    ).toEqual({ description: null })
  })
})

describe('toCreateFormFieldDto', () => {
  it('keeps the trimmed, non-empty options of a choice field', () => {
    expect(
      toCreateFormFieldDto('form-1', {
        key: ' level ',
        type: 'dropdown',
        label: ' Level ',
        helpText: '',
        required: false,
        options: [' Beginner ', '', 'Expert'],
        settings: null,
      }),
    ).toEqual({
      formId: 'form-1',
      key: 'level',
      type: 'dropdown',
      label: 'Level',
      helpText: null,
      required: false,
      options: ['Beginner', 'Expert'],
    })
  })

  it('sends no options for a field that is not a choice', () => {
    expect(
      toCreateFormFieldDto('form-1', {
        key: 'email',
        type: 'email',
        label: 'Email',
        helpText: '',
        required: true,
        options: ['left over'],
        settings: null,
      }).options,
    ).toBeNull()
  })
})

describe('toUpdateFormFieldDto', () => {
  const field = toEventFormDetail(draftFormDto).fields[1]

  it('leaves out required and options when they did not change', () => {
    expect(
      toUpdateFormFieldDto(field, {
        label: 'Your track',
        helpText: trackFieldDto.helpText ?? '',
        required: true,
        options: ['Web', 'AI'],
        settings: null,
      }),
    ).toEqual({
      label: 'Your track',
      helpText: 'Pick the track you want to compete in.',
    })
  })

  it('sends changed options and required', () => {
    expect(
      toUpdateFormFieldDto(field, {
        label: 'Track',
        helpText: '',
        required: false,
        options: ['Web', 'AI', 'Security'],
        settings: null,
      }),
    ).toEqual({
      label: 'Track',
      helpText: null,
      required: false,
      options: ['Web', 'AI', 'Security'],
    })
  })
})

describe('toLinkWebhookDto', () => {
  it('trims both values', () => {
    expect(
      toLinkWebhookDto({ webhookId: ' wh_1 ', signingSecret: ' s3cr3t\n' }),
    ).toEqual({ webhookId: 'wh_1', signingSecret: 's3cr3t' })
  })
})

describe('toFieldKey', () => {
  it('turns a label into a key MCID accepts', () => {
    expect(toFieldKey('Année d’étude')).toBe('annee_d_etude')
    expect(toFieldKey('  T-shirt size? ')).toBe('t_shirt_size')
    expect(toFieldKey('2nd choice')).toBe('f_2nd_choice')
    expect(toFieldKey('!!!')).toBe('')
  })
})

describe('toSlug', () => {
  it('turns a name into a link segment', () => {
    expect(toSlug('Hackathon 2026: Registration!')).toBe(
      'hackathon-2026-registration',
    )
    expect(toSlug('Été  -- Feedback')).toBe('ete-feedback')
  })

  it("stays within MCID's 64-character webhook slug, without a trailing dash", () => {
    expect(toSlug(`${'a'.repeat(63)} b`)).toBe('a'.repeat(63))
    expect(toSlug('word '.repeat(30)).length).toBeLessThanOrEqual(64)
  })
})

describe('toFormError', () => {
  it('words a known refusal and points at its field', () => {
    expect(
      toFormError(
        apiError(409, { statusCode: EnumFormStatusCodeError.slugTaken }),
      ),
    ).toEqual({
      message: 'Another form already uses this link.',
      fields: { slug: 'Another form already uses this link.' },
      unavailable: false,
    })
  })

  it('shows the API’s reason when a form is not ready to open', () => {
    expect(
      toFormError(
        apiError(409, {
          statusCode: EnumFormStatusCodeError.notReadyToOpen,
          message: 'Form has no fields',
        }),
      ).message,
    ).toBe('Form has no fields')
  })

  it('marks a webhook sync MCID cannot do yet as unavailable', () => {
    expect(
      toFormError(
        apiError(503, {
          statusCode: EnumFormStatusCodeError.webhookSyncUnavailable,
        }),
      ).unavailable,
    ).toBe(true)
  })

  it('attaches validation errors to their fields', () => {
    expect(
      toFormError(
        apiError(422, {
          errors: [
            { path: 'slug', message: 'Invalid slug' },
            { path: 'slug', message: 'Too long' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { slug: 'Invalid slug' },
      unavailable: false,
    })
  })

  it('words network, permission and unknown failures', () => {
    expect(toFormError(apiError(0)).message).toMatch(/cannot be reached/)
    expect(toFormError(apiError(403)).message).toMatch(/permission/)
    expect(toFormError(new Error('boom')).message).toBe(
      'Something went wrong. Try again.',
    )
  })
})

describe('field settings', () => {
  const field = toEventFormDetail(draftFormDto).fields[1]
  const base = {
    label: 'Track',
    helpText: trackFieldDto.helpText ?? '',
    required: true,
    options: ['Web', 'AI'],
  }

  it('sends the limits of a new field, leaving out the empty ones', () => {
    expect(
      toCreateFormFieldDto('form-1', {
        key: 'age',
        type: 'number',
        label: 'Age',
        helpText: '',
        required: false,
        options: [],
        settings: { min: 16, max: undefined, integer: true },
      }).settings,
    ).toEqual({ min: 16, integer: true })
  })

  it('sends no settings key for a field without limits', () => {
    expect(
      toCreateFormFieldDto('form-1', {
        key: 'bio',
        type: 'long_text',
        label: 'Bio',
        helpText: '',
        required: false,
        options: [],
        settings: {},
      }),
    ).not.toHaveProperty('settings')
  })

  it('sends changed limits on an update, and only then', () => {
    expect(
      toUpdateFormFieldDto(field, { ...base, settings: null }),
    ).not.toHaveProperty('settings')
    expect(
      toUpdateFormFieldDto(field, { ...base, settings: { maxLength: 40 } }),
    ).toMatchObject({ settings: { maxLength: 40 } })
  })

  it('clears the limits with null when they were removed', () => {
    const limited = { ...field, settings: { maxLength: 40 } }
    expect(
      toUpdateFormFieldDto(limited, { ...base, settings: null }),
    ).toMatchObject({ settings: null })
  })
})

describe('toSettings', () => {
  it('keeps what is filled in and drops the rest', () => {
    expect(
      toSettings({ min: 1, max: undefined, minLength: Number.NaN }),
    ).toEqual({
      min: 1,
    })
  })

  it('is null for nothing at all', () => {
    expect(toSettings({})).toBeNull()
    expect(toSettings(null)).toBeNull()
  })
})
