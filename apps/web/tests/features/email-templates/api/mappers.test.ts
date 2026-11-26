import { describe, expect, it } from 'vitest'
import {
  EnumEmailStatusCodeError,
  EnumEventStatusCodeError,
  EnumWorkflowStatusCodeError,
} from '@hr-event/contracts'
import {
  toEmailDelivery,
  toEmailSendError,
  toEmailTemplate,
  toEmailTemplateError,
  toResendOutcome,
  toSendOutcome,
  toSendPreview,
  toSendTargetDto,
  toTemplatePreview,
} from '@/features/email-templates/api/mappers'
import { ApiError } from '@/shared/types'
import {
  failedDeliveryDto,
  sendPreviewDto,
  sentDeliveryDto,
} from '../../../mocks/email-sends'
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

describe('toEmailDelivery', () => {
  it('turns the dates into Dates and keeps the recipient snapshot', () => {
    expect(toEmailDelivery(sentDeliveryDto)).toEqual({
      id: sentDeliveryDto.id,
      eventPersonId: sentDeliveryDto.eventPersonId,
      kind: 'accepted',
      status: 'sent',
      attempts: 1,
      recipientName: 'Amina K.',
      recipientEmail: 'amina@example.com',
      errorSummary: null,
      sentAt: new Date('2026-12-01T09:30:00.000Z'),
      createdAt: new Date('2026-12-01T09:29:00.000Z'),
    })
  })

  it('keeps a missing send time and the error summary of a failure', () => {
    expect(toEmailDelivery(failedDeliveryDto)).toMatchObject({
      status: 'failed',
      sentAt: null,
      errorSummary: 'The email provider refused the message',
    })
  })
})

describe('toSendPreview', () => {
  it('names the recipient count and shows the sample as text lines', () => {
    expect(toSendPreview(sendPreviewDto)).toEqual({
      recipientCount: 48,
      sample: {
        subject: 'You are in: Hackathon 2026',
        lines: ['Dear Amina,', 'See you on <Saturday>.'],
      },
    })
  })
})

describe('send outcomes and target', () => {
  it('keeps the counts of a send and of a resend', () => {
    expect(
      toSendOutcome({ queued: 48, alreadySent: 2, skippedStaff: 1 }),
    ).toEqual({ queued: 48, alreadySent: 2, skippedStaff: 1 })
    expect(toResendOutcome({ resent: 3, skipped: 7 })).toEqual({ resent: 3 })
  })

  it('sends exactly the event, workflow and kind', () => {
    expect(
      toSendTargetDto({ eventId: 'e', workflowId: 'w', kind: 'rejected' }),
    ).toEqual({ eventId: 'e', workflowId: 'w', kind: 'rejected' })
  })
})

describe('toEmailSendError', () => {
  it.each([
    [0, undefined, 'The server cannot be reached'],
    [401, undefined, 'Your session has ended'],
    [403, undefined, 'You do not have permission to send emails.'],
    [409, EnumEmailStatusCodeError.noRecipients, 'Nobody in this workflow'],
    [409, EnumEmailStatusCodeError.sendTemplateMissing, 'no template'],
    [409, EnumEmailStatusCodeError.sendNotFailed, 'not failed any more'],
    [404, EnumEmailStatusCodeError.sendNotFound, 'no longer exists'],
    [404, EnumEventStatusCodeError.notFound, 'This event no longer exists.'],
    [404, EnumWorkflowStatusCodeError.notFound, 'This workflow no longer'],
    [400, undefined, 'refused as invalid'],
    [500, undefined, 'Something went wrong'],
  ])('words a %i (statusCode %s)', (status, statusCode, expected) => {
    expect(toEmailSendError(apiError(status, { statusCode }))).toContain(
      expected,
    )
  })

  it('falls back for anything that is not an API error', () => {
    expect(toEmailSendError(new Error('boom'))).toBe(
      'Something went wrong. Try again.',
    )
  })
})
