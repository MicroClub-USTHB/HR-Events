import { http, HttpResponse } from 'msw'
import type {
  EmailDeliveryDto,
  EmailPreviewResult,
  EmailResendFailedRequest,
  EmailResendResult,
  EmailSendRequest,
  EmailSendResult,
} from '@hr-event/contracts'
import { apiUrl, corsHeaders, eventDto } from './handlers'

// Email-send fixtures typed with the contract, so a contract change breaks the tests (scope S14).
// Handlers are added per test with server.use(...).

export const participantsWorkflow = {
  id: 'a1c3e5f7-4d6b-4b8c-8e2a-3c5e7a9b1d43',
  name: 'Participants',
}
export const staffWorkflow = {
  id: 'e5a7c9d1-8b0f-4f2a-8c6e-7a9c1e3f5b87',
  name: 'Staff',
}
export const sendWorkflows = [participantsWorkflow, staffWorkflow]

export const sendPreviewDto: EmailPreviewResult = {
  eligibleCount: 48,
  sampleSubject: 'You are in: Hackathon 2026',
  sampleHtml: 'Dear Amina,<br>See you on &lt;Saturday&gt;.',
}

export const sendResultDto: EmailSendResult = {
  queued: 48,
  alreadySent: 2,
  skippedStaff: 0,
}

export const sentDeliveryDto: EmailDeliveryDto = {
  id: '9c1d2e3f-0000-4000-8000-000000000001',
  eventId: eventDto.id,
  eventPersonId: '8b2c3d4e-0000-4000-8000-000000000001',
  kind: 'accepted',
  status: 'sent',
  attempts: 1,
  recipientEmail: 'amina@example.com',
  recipientName: 'Amina K.',
  errorSummary: null,
  sentAt: '2026-12-01T09:30:00.000Z',
  createdBy: '123456789012345678',
  createdAt: '2026-12-01T09:29:00.000Z',
  updatedAt: '2026-12-01T09:30:00.000Z',
}

export const failedDeliveryDto: EmailDeliveryDto = {
  ...sentDeliveryDto,
  id: '9c1d2e3f-0000-4000-8000-000000000002',
  eventPersonId: '8b2c3d4e-0000-4000-8000-000000000002',
  status: 'failed',
  attempts: 5,
  recipientEmail: 'yanis@example.com',
  recipientName: 'Yanis B.',
  errorSummary: 'The email provider refused the message',
  sentAt: null,
}

export const pendingDeliveryDto: EmailDeliveryDto = {
  ...sentDeliveryDto,
  id: '9c1d2e3f-0000-4000-8000-000000000003',
  eventPersonId: '8b2c3d4e-0000-4000-8000-000000000003',
  status: 'pending',
  attempts: 0,
  recipientEmail: 'sara@example.com',
  recipientName: 'Sara B.',
  sentAt: null,
}

export const sendError = (status: number, statusCode?: number) =>
  HttpResponse.json(
    { statusCode, message: 'Refused' },
    { status, headers: corsHeaders },
  )

export const previewHandler = (body: EmailPreviewResult = sendPreviewDto) =>
  http.post(`${apiUrl}/v1/staff/email/preview`, () =>
    HttpResponse.json({ data: body }, { status: 201, headers: corsHeaders }),
  )

export const sendHandler = (
  onSend?: (body: EmailSendRequest) => void,
  result: EmailSendResult = sendResultDto,
) =>
  http.post<never, EmailSendRequest>(
    `${apiUrl}/v1/staff/email/send`,
    async ({ request }) => {
      onSend?.(await request.json())
      return HttpResponse.json(
        { data: result },
        { status: 202, headers: corsHeaders },
      )
    },
  )

/**
 * Answers the list like the API: filtered by kind and status, paged. The count queries read `total` of a one-row page.
 * `rows` is called on every request, so a test can change the rows between polls.
 */
export const deliveriesHandler = (
  rows: () => EmailDeliveryDto[],
  onRequest?: (url: URL) => void,
) =>
  http.get(`${apiUrl}/v1/staff/email/list`, ({ request }) => {
    const url = new URL(request.url)
    onRequest?.(url)
    const kind = url.searchParams.get('kind')
    const status = url.searchParams.get('status')
    const page = Number(url.searchParams.get('page') ?? 1)
    const pageSize = Number(url.searchParams.get('pageSize') ?? 20)
    const matching = rows().filter(
      (row) =>
        (kind === null || row.kind === kind) &&
        (status === null || row.status === status),
    )
    return HttpResponse.json(
      {
        data: matching.slice((page - 1) * pageSize, page * pageSize),
        total: matching.length,
        page,
        pageSize,
      },
      { headers: corsHeaders },
    )
  })

export const resendHandler = (onResend?: (id: string) => void) =>
  http.post<{ id: string }>(
    `${apiUrl}/v1/staff/email/resend/:id`,
    ({ params }) => {
      onResend?.(params.id)
      const dto: EmailDeliveryDto = {
        ...failedDeliveryDto,
        id: params.id,
        status: 'pending',
        attempts: 0,
        errorSummary: null,
      }
      return HttpResponse.json({ data: dto }, { headers: corsHeaders })
    },
  )

export const resendFailedHandler = (
  onResend?: (body: EmailResendFailedRequest) => void,
  result: EmailResendResult = { resent: 1, skipped: 1 },
) =>
  http.post<never, EmailResendFailedRequest>(
    `${apiUrl}/v1/staff/email/resend-failed`,
    async ({ request }) => {
      onResend?.(await request.json())
      return HttpResponse.json(
        { data: result },
        { status: 201, headers: corsHeaders },
      )
    },
  )
