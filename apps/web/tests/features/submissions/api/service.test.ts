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
