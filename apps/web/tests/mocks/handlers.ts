import { http, HttpResponse } from 'msw'
import type {
  EmailPreviewRequest,
  EmailPreviewResult,
  EmailSendRequest,
  EmailSendResult,
  DeliveryRecord,
  ResendResult,
  EmailCapabilities,
  EventDto,
  WorkflowDto,
  MeDto,
  ApiResponse,
} from '@hr-event/contracts'

const API_BASE = 'http://localhost:4000'

export const mockEvents: EventDto[] = [
  {
    id: 'ev-1',
    name: 'Hackathon 2026',
    startsAt: '2026-11-01T09:00:00Z',
    endsAt: '2026-11-02T18:00:00Z',
    location: 'Auditorium A',
  },
  {
    id: 'ev-2',
    name: 'DevFest 2026',
    startsAt: '2026-12-05T09:00:00Z',
    endsAt: '2026-12-05T18:00:00Z',
    location: 'Cyber Park',
  },
]

export const mockWorkflows: WorkflowDto[] = [
  {
    id: 'wf-1',
    eventId: 'ev-1',
    name: 'Participants Workflow',
  },
  {
    id: 'wf-2',
    eventId: 'ev-1',
    name: 'Mentors Workflow',
  },
]

export const mockMe: MeDto = {
  discordId: '123456789',
  displayName: 'Alice HR',
  permissions: ['events.email.send', 'events.create'],
}

export const mockDeliveries: DeliveryRecord[] = [
  {
    id: 'del-1',
    eventId: 'ev-1',
    recipientEmail: 'alex@example.com',
    recipientName: 'Alex Smith',
    kind: 'accepted',
    status: 'sent',
    attempts: 1,
    sentAt: '2026-10-24T12:00:00Z',
    createdAt: '2026-10-24T11:59:00Z',
    updatedAt: '2026-10-24T12:00:00Z',
  },
  {
    id: 'del-2',
    eventId: 'ev-1',
    recipientEmail: 'bob@example.com',
    recipientName: 'Bob Jones',
    kind: 'accepted',
    status: 'failed',
    attempts: 3,
    errorSummary: 'SMTP connection timeout',
    createdAt: '2026-10-24T11:59:00Z',
    updatedAt: '2026-10-24T12:05:00Z',
  },
  {
    id: 'del-3',
    eventId: 'ev-1',
    recipientEmail: 'charlie@example.com',
    recipientName: 'Charlie Brown',
    kind: 'accepted',
    status: 'pending',
    attempts: 0,
    createdAt: '2026-10-24T12:06:00Z',
    updatedAt: '2026-10-24T12:06:00Z',
  },
]

export const handlers = [
  // Auth Me
  http.get(`${API_BASE}/v1/staff/auth/me`, () => {
    return HttpResponse.json<ApiResponse<MeDto>>({
      data: mockMe,
    })
  }),

  // Events list
  http.get(`${API_BASE}/v1/staff/event/list`, () => {
    return HttpResponse.json<ApiResponse<EventDto[]>>({
      data: mockEvents,
    })
  }),

  // Workflows list
  http.get(`${API_BASE}/v1/staff/workflow/list`, ({ request }) => {
    const url = new URL(request.url)
    const eventId = url.searchParams.get('eventId')
    const filtered = mockWorkflows.filter((w) => w.eventId === eventId)
    return HttpResponse.json<ApiResponse<WorkflowDto[]>>({
      data: filtered,
    })
  }),

  // Email Capabilities
  http.get(`${API_BASE}/v1/staff/email/capabilities`, () => {
    return HttpResponse.json<ApiResponse<EmailCapabilities>>({
      data: { realProvider: true },
    })
  }),

  // Email Preview
  http.post(`${API_BASE}/v1/staff/email/preview`, async ({ request }) => {
    const body = (await request.json()) as EmailPreviewRequest
    if (!body.eventId || !body.workflowId || !body.kind) {
      return new HttpResponse(null, { status: 400 })
    }
    return HttpResponse.json<ApiResponse<EmailPreviewResult>>({
      data: {
        eligibleCount: 48,
        sampleSubject: `Welcome to the event (${body.kind})`,
        sampleHtml: `<p>Dear participant, congratulations! You have been <strong>${body.kind}</strong>.</p>`,
      },
    })
  }),

  // Email Send
  http.post(`${API_BASE}/v1/staff/email/send`, async ({ request }) => {
    const body = (await request.json()) as EmailSendRequest
    if (!body.eventId || !body.workflowId || !body.kind) {
      return new HttpResponse(null, { status: 400 })
    }
    return HttpResponse.json<ApiResponse<EmailSendResult>>(
      {
        data: {
          queued: 48,
          alreadySent: 2,
          skippedStaff: 0,
        },
      },
      { status: 202 },
    )
  }),

  // Email List Deliveries
  http.get(`${API_BASE}/v1/staff/email/list`, ({ request }) => {
    const url = new URL(request.url)
    const eventId = url.searchParams.get('eventId')
    const status = url.searchParams.get('status')
    const kind = url.searchParams.get('kind')

    let filtered = mockDeliveries.filter((d) => d.eventId === eventId)
    if (status) {
      filtered = filtered.filter((d) => d.status === status)
    }
    if (kind) {
      filtered = filtered.filter((d) => d.kind === kind)
    }

    return HttpResponse.json<ApiResponse<DeliveryRecord[]>>({
      data: filtered,
    })
  }),

  // Resend One
  http.post(`${API_BASE}/v1/staff/email/resend/:id`, () => {
    return HttpResponse.json<ApiResponse<ResendResult>>({
      data: {
        resent: 1,
        skipped: 0,
      },
    })
  }),

  // Resend Failed
  http.post(`${API_BASE}/v1/staff/email/resend-failed`, () => {
    return HttpResponse.json<ApiResponse<ResendResult>>({
      data: {
        resent: 1,
        skipped: 0,
      },
    })
  }),
]
