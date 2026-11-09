import { describe, expect, it } from 'vitest'
import {
  toEmailTemplate,
  toEmailTemplateError,
  toTemplatePreview,
} from '@/features/email-templates/api/mappers'
import { ApiError } from '@/shared/types'
import { acceptedOverrideDto } from '../../../mocks/handlers'

const apiError = (status: number, body?: unknown) =>
  new ApiError(status, 'Request failed', body)

describe('toEmailTemplate', () => {
  it('keeps every wire field', () => {
    expect(toEmailTemplate(acceptedOverrideDto)).toEqual({
      id: acceptedOverrideDto.id,
      eventId: acceptedOverrideDto.eventId,
      personTypeId: acceptedOverrideDto.personTypeId,
      kind: 'accepted',
      subject: 'Judge {{eventName}}',
      body: 'Dear {{name}},\n\nThank you for judging.',
      updatedBy: '123456789012345678',
    })
  })
})

describe('toTemplatePreview', () => {
  it('splits the body on its line breaks and unescapes it into text', () => {
    expect(
      toTemplatePreview({
        subject: 'You are in: Hackathon',
        body: 'Hi Sam,<br>\n<br>\nBring &lt;your&gt; laptop &amp; &quot;charger&quot; &#39;ok&#39;',
      }),
    ).toEqual({
      subject: 'You are in: Hackathon',
      lines: ['Hi Sam,', '', `Bring <your> laptop & "charger" 'ok'`],
    })
  })

  it('unescapes each entity once only', () => {
    expect(
      toTemplatePreview({ subject: '', body: '&amp;lt;b&amp;gt;' }).lines,
    ).toEqual(['&lt;b&gt;'])
  })
})

describe('toEmailTemplateError', () => {
  it('names the unknown variables under the body field', () => {
    const message =
      'Unknown variables: {{foo}}, {{qrCode}}. Use the variable list.'
    expect(
      toEmailTemplateError(
        apiError(400, {
          statusCode: 51801,
          metadata: { unknown: ['foo', 'qrCode'], allowed: ['name'] },
        }),
      ),
    ).toEqual({ message, fields: { body: message } })
  })

  it('words a duplicate scope and a missing template', () => {
    expect(
      toEmailTemplateError(apiError(409, { statusCode: 51802 })).message,
    ).toMatch(/already exists/)
    expect(
      toEmailTemplateError(apiError(404, { statusCode: 51800 })).message,
    ).toBe('This template no longer exists. Reload the page.')
  })

  it('tells apart a missing event and an archived person type', () => {
    expect(
      toEmailTemplateError(apiError(404, { statusCode: 51000 })).message,
    ).toBe('This event no longer exists.')
    expect(
      toEmailTemplateError(apiError(400, { statusCode: 51203 })).message,
    ).toBe('This person type is archived: choose another one.')
  })

  it('maps invalid input to its fields, first message per field', () => {
    expect(
      toEmailTemplateError(
        apiError(400, {
          errors: [
            { path: 'subject', message: 'The subject must be one line' },
            { path: 'subject', message: 'Too long' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { subject: 'The subject must be one line' },
    })
  })

  it('words network, permission and unknown failures', () => {
    expect(toEmailTemplateError(apiError(0)).message).toMatch(
      /cannot be reached/,
    )
    expect(toEmailTemplateError(apiError(403)).message).toBe(
      'You do not have permission to do this.',
    )
    expect(toEmailTemplateError(new Error('boom')).message).toBe(
      'Something went wrong. Try again.',
    )
  })
})
