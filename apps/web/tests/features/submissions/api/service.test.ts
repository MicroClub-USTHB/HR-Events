import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { submissionsService } from '@/features/submissions/api/service'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const formId = '5e0a1b2c-0000-4000-8000-000000000001'

const statusDto = {
  formId,
  waitingCount: 4,
  lastError: null,
  webhookInactive: false,
  lastPulledAt: '2026-11-20T10:15:00.000Z',
}

const pullDto = {
  formId,
  newSubmissions: 12,
  skipped: 3,
  unlinked: 1,
  lastPulledAt: '2026-11-20T10:15:00.000Z',
}

describe('submissionsService', () => {
  it('reads the status of one form', async () => {
    let url = ''
    server.use(
      http.get(
        `${apiUrl}/v1/staff/submission/status/${formId}`,
        ({ request }) => {
          url = request.url
          return HttpResponse.json(
            { data: statusDto },
            { headers: corsHeaders },
          )
        },
      ),
    )

    await expect(submissionsService.status(formId)).resolves.toEqual(statusDto)
    expect(url).toBe(`${apiUrl}/v1/staff/submission/status/${formId}`)
  })

  it('pulls the form and unwraps the counts', async () => {
    let method = ''
    server.use(
      http.post(
        `${apiUrl}/v1/staff/submission/pull/${formId}`,
        ({ request }) => {
          method = request.method
          return HttpResponse.json({ data: pullDto }, { headers: corsHeaders })
        },
      ),
    )

    await expect(submissionsService.pull(formId)).resolves.toEqual(pullDto)
    expect(method).toBe('POST')
  })

  it('lists a page of responses with every filter as a query param', async () => {
    const params = {
      formId,
      page: 2,
      pageSize: 20,
      search: 'sara',
      current: true,
      linked: false,
      teamId: '3f2a6c1e-5b7d-4e9f-8a0b-1c2d3e4f5a61',
      dateFrom: '2026-11-01T00:00:00.000Z',
      dateTo: '2026-11-20T23:59:59.999Z',
    }
    let url = ''
    const listItem = {
      id: '5d2e1c3b-0000-4000-8000-000000000002',
      formId,
      receivedAt: '2026-11-20T09:58:00.000Z',
      isCurrent: true,
      submitterEmail: 'sara@example.com',
      submitterDiscordId: null,
      unlinkedReason: null,
      person: null,
      eventPerson: null,
      preview: {},
      createdAt: '2026-11-20T09:58:00.000Z',
      updatedAt: '2026-11-20T09:58:00.000Z',
    }
    server.use(
      http.get(`${apiUrl}/v1/staff/submission/list`, ({ request }) => {
        url = request.url
        return HttpResponse.json(
          { data: [listItem], total: 21, page: 2, pageSize: 20 },
          { headers: corsHeaders },
        )
      }),
    )

    const page = await submissionsService.list(params)

    expect(page.total).toBe(21)
    expect(page.data[0]?.id).toBe(listItem.id)
    const query = new URL(url).searchParams
    expect(query.get('page')).toBe('2')
    expect(query.get('pageSize')).toBe('20')
    expect(query.get('search')).toBe('sara')
    expect(query.get('current')).toBe('true')
    expect(query.get('linked')).toBe('false')
    expect(query.get('teamId')).toBe(params.teamId)
    expect(query.get('dateFrom')).toBe(params.dateFrom)
    expect(query.get('dateTo')).toBe(params.dateTo)
  })

  it('reads one submission with its answers and history', async () => {
    const id = '5d2e1c3b-0000-4000-8000-000000000002'
    const detail = {
      id,
      formId,
      mcidSubmissionId: 'mcid-1',
      clientRef: 'ref-1',
      receivedAt: '2026-11-20T09:58:00.000Z',
      ingestedAt: '2026-11-20T10:00:00.000Z',
      submitterEmail: null,
      submitterDiscordId: null,
      eventPersonId: null,
      isCurrent: true,
      unlinkedReason: null,
      person: null,
      eventPerson: null,
      answers: [],
      history: [],
      createdAt: '2026-11-20T09:58:00.000Z',
      updatedAt: '2026-11-20T09:58:00.000Z',
    }
    let url = ''
    server.use(
      http.get(`${apiUrl}/v1/staff/submission/get/${id}`, ({ request }) => {
        url = request.url
        return HttpResponse.json({ data: detail }, { headers: corsHeaders })
      }),
    )

    await expect(submissionsService.get(id)).resolves.toEqual(detail)
    expect(url).toBe(`${apiUrl}/v1/staff/submission/get/${id}`)
  })

  it('uploads the CSV export as multipart form data', async () => {
    let body = ''
    server.use(
      http.post(
        `${apiUrl}/v1/staff/submission/import-csv/${formId}`,
        async ({ request }) => {
          // jsdom hands the multipart body over as a string; the browser writes the boundary.
          body = await request.text()
          return HttpResponse.json({ data: pullDto }, { headers: corsHeaders })
        },
      ),
    )
    const file = new File(['id,email\n1,sara@example.com'], 'export.csv', {
      type: 'text/csv',
    })

    await expect(submissionsService.importCsv(formId, file)).resolves.toEqual(
      pullDto,
    )

    expect(body).toContain('export.csv')
    expect(body).toContain('sara@example.com')
  })
})
