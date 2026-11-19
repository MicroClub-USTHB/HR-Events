import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SubmissionStatusCard } from '@/features/submissions'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const formId = '5e0a1b2c-0000-4000-8000-000000000001'
const statusPath = `${apiUrl}/v1/staff/submission/status/${formId}`
const pullPath = `${apiUrl}/v1/staff/submission/pull/${formId}`
const importPath = `${apiUrl}/v1/staff/submission/import-csv/${formId}`

interface StatusOverrides {
  waitingCount?: number
  lastError?: string | null
  webhookInactive?: boolean
  lastPulledAt?: string | null
}

function serveStatus({
  waitingCount = 0,
  lastError = null,
  webhookInactive = false,
  lastPulledAt = null,
}: StatusOverrides = {}) {
  server.use(
    http.get(statusPath, () =>
      HttpResponse.json(
        {
          data: {
            formId,
            waitingCount,
            lastError,
            webhookInactive,
            lastPulledAt,
          },
        },
        { headers: corsHeaders },
      ),
    ),
  )
}

const pullResult = {
  formId,
  newSubmissions: 12,
  skipped: 3,
  unlinked: 1,
  lastPulledAt: '2026-11-20T10:15:00.000Z',
}

const renderCard = (permissions: ('events.create' | 'events.review')[]) =>
  renderWithRouter(<SubmissionStatusCard formId={formId} />, { permissions })

describe('SubmissionStatusCard', () => {
  it('shows how many registrations are waiting for MCID', async () => {
    serveStatus({ waitingCount: 2 })
    await renderCard(['events.create'])

    expect(
      await screen.findByText(/2 registrations waiting for Micro Club ID/),
    ).toBeVisible()
  })

  it('says when nothing is waiting', async () => {
    serveStatus({ waitingCount: 0 })
    await renderCard(['events.create'])

    expect(await screen.findByText(/No registration is waiting/)).toBeVisible()
  })

  it('warns when the form webhook is inactive', async () => {
    serveStatus({ waitingCount: 1, webhookInactive: true })
    await renderCard(['events.create'])

    expect(
      await screen.findByText(/The form's MCID webhook is inactive/),
    ).toBeVisible()
  })

  it('says when the form was never pulled', async () => {
    serveStatus({ lastPulledAt: null })
    await renderCard(['events.create'])

    expect(await screen.findByText(/Never pulled yet/)).toBeVisible()
  })

  it('shows the last pull, its failure and a retry', async () => {
    serveStatus({
      lastPulledAt: '2026-11-15T10:15:00.000Z',
      lastError: 'McidUnavailableException',
    })
    await renderCard(['events.create'])

    expect(await screen.findByText(/Last pull:/)).toBeVisible()
    expect(screen.getByText(/15 Nov 2026/)).toBeVisible()
    expect(screen.getByText('The last attempt failed')).toBeVisible()
    expect(screen.getByText(/Micro Club ID did not answer/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
  })

  it('pulls now, shows the pending state, then the number of new submissions', async () => {
    serveStatus()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let pulls = 0
    server.use(
      http.post(pullPath, async () => {
        pulls += 1
        await gate
        return HttpResponse.json({ data: pullResult }, { headers: corsHeaders })
      }),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    const pullButton = await screen.findByRole('button', { name: 'Pull now' })
    await user.click(pullButton)

    // Focusable while pending, so it reports aria-disabled instead of the disabled attribute.
    await waitFor(() =>
      expect(pullButton).toHaveAttribute('aria-disabled', 'true'),
    )
    expect(pullButton).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('button', { name: 'Import CSV' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    release()

    expect(
      await screen.findByText(
        'Pulled 12 new submissions. 3 rows already stored. 1 submission stored but not linked to a person.',
      ),
    ).toBeVisible()
    expect(pulls).toBe(1)
  })

  it('explains a refused pull and offers a retry', async () => {
    serveStatus()
    server.use(
      http.post(pullPath, () =>
        HttpResponse.json(
          {
            statusCode: 51502,
            message: 'Form has no linked MCID webhook',
          },
          { status: 409, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    await user.click(await screen.findByRole('button', { name: 'Pull now' }))

    expect(await screen.findByText('The pull failed')).toBeVisible()
    expect(screen.getByText(/has no linked MCID webhook/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
  })

  it('says the cursor is unchanged when MCID is unreachable', async () => {
    serveStatus()
    server.use(
      http.post(pullPath, () =>
        HttpResponse.json(
          { message: 'MCID service is unavailable' },
          { status: 503, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    await user.click(await screen.findByRole('button', { name: 'Pull now' }))

    expect(
      await screen.findByText(/The cursor was left unchanged/),
    ).toBeVisible()
  })

  it('imports a chosen CSV export and reports the new submissions', async () => {
    serveStatus()
    let sentFileName: string | null = null
    server.use(
      http.post(importPath, async ({ request }) => {
        // Multipart, not the client's JSON default: the API reads the `file` field.
        // Node 24's undici parser crashes on request.formData() in JSDOM, so inspect the multipart body.
        const contentType = request.headers.get('content-type') ?? ''
        const bodyText = await request.text()
        const match = bodyText.match(/name="file"; filename="([^"]+)"/)
        if (contentType.includes('multipart/form-data') && match) {
          sentFileName = match[1]
        }
        return HttpResponse.json(
          {
            data: { ...pullResult, newSubmissions: 2, skipped: 0, unlinked: 0 },
          },
          { headers: corsHeaders },
        )
      }),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    const file = new File(['id,email\n1,sara@example.com'], 'export.csv', {
      type: 'text/csv',
    })
    await user.upload(screen.getByLabelText('CSV export file'), file)

    expect(await screen.findByText(/export\.csv \(0 KB\)/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Import' }))

    expect(await screen.findByText('Imported 2 new submissions.')).toBeVisible()
    expect(sentFileName).toBe('export.csv')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Import CSV' })).toHaveFocus(),
    )
  })

  it('returns focus to the picker when a chosen file is cancelled', async () => {
    serveStatus()
    const user = userEvent.setup()
    await renderCard(['events.create'])

    const file = new File(['id\n1'], 'export.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText('CSV export file'), file)
    await user.click(await screen.findByRole('button', { name: 'Cancel' }))

    expect(screen.queryByText(/export\.csv/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import CSV' })).toHaveFocus()
  })

  it('does not import a chosen file while a pull is running', async () => {
    serveStatus()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let imports = 0
    server.use(
      http.post(pullPath, async () => {
        await gate
        return HttpResponse.json({ data: pullResult }, { headers: corsHeaders })
      }),
      http.post(importPath, () => {
        imports += 1
        return HttpResponse.json({ data: pullResult }, { headers: corsHeaders })
      }),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    const file = new File(['id\n1'], 'export.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText('CSV export file'), file)
    await user.click(await screen.findByRole('button', { name: 'Pull now' }))

    const importButton = screen.getByRole('button', { name: 'Import' })
    await waitFor(() =>
      expect(importButton).toHaveAttribute('aria-disabled', 'true'),
    )
    await user.click(importButton)
    expect(imports).toBe(0)

    release()
    expect(await screen.findByText(/^Pulled 12 new submissions/)).toBeVisible()
  })

  it('refuses a file that is not a CSV before sending it', async () => {
    serveStatus()
    let called = false
    server.use(
      http.post(importPath, () => {
        called = true
        return HttpResponse.json({ data: pullResult }, { headers: corsHeaders })
      }),
    )
    // applyAccept off: the point is the app's own check, which runs on a file the browser would filter out.
    const user = userEvent.setup({ applyAccept: false })
    await renderCard(['events.create'])

    const file = new File(['id,email\n1,sara@example.com'], 'export.txt', {
      type: 'text/plain',
    })
    await user.upload(screen.getByLabelText('CSV export file'), file)

    expect(
      await screen.findByText('This file cannot be imported'),
    ).toBeVisible()
    expect(
      screen.getByText(/Choose the \.csv file exported from Micro Club ID/),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Import' }),
    ).not.toBeInTheDocument()
    expect(called).toBe(false)
  })

  it('shows the API reason when a CSV is refused', async () => {
    serveStatus()
    server.use(
      http.post(importPath, () =>
        HttpResponse.json(
          {
            statusCode: 51504,
            message: 'CSV import failed: row 2 has no submission id',
          },
          { status: 422, headers: corsHeaders },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    const file = new File(['email\nsara@example.com'], 'export.csv', {
      type: 'text/csv',
    })
    await user.upload(screen.getByLabelText('CSV export file'), file)
    await user.click(await screen.findByRole('button', { name: 'Import' }))

    expect(
      await screen.findByText('The CSV file was not imported'),
    ).toBeVisible()
    expect(screen.getByText(/row 2 has no submission id/)).toBeVisible()
  })

  it('is not read by a member without events.create', async () => {
    serveStatus({ waitingCount: 3 })
    await renderCard(['events.review'])

    expect(
      screen.queryByRole('region', { name: 'Registrations and pull' }),
    ).not.toBeInTheDocument()
  })

  it('hides itself when the API refuses the permission', async () => {
    server.use(
      http.get(statusPath, () =>
        HttpResponse.json(
          { message: 'Forbidden' },
          { status: 403, headers: corsHeaders },
        ),
      ),
    )
    await renderCard(['events.create'])

    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Registrations and pull' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('keeps the last status when a refresh fails', async () => {
    serveStatus({ waitingCount: 2 })
    const user = userEvent.setup()
    await renderCard(['events.create'])

    expect(
      await screen.findByText(/2 registrations waiting for Micro Club ID/),
    ).toBeVisible()

    server.use(
      http.get(statusPath, () =>
        HttpResponse.json(
          { message: 'Internal server error' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(
      await screen.findByText(/The status could not be refreshed/),
    ).toBeVisible()
    expect(
      screen.getByText(/2 registrations waiting for Micro Club ID/),
    ).toBeVisible()
  })

  it('offers a retry when the status cannot be read', async () => {
    let calls = 0
    server.use(
      http.get(statusPath, () => {
        calls += 1
        return calls === 1
          ? HttpResponse.json(
              { message: 'Internal server error' },
              { status: 500, headers: corsHeaders },
            )
          : HttpResponse.json(
              {
                data: {
                  formId,
                  waitingCount: 5,
                  lastError: null,
                  webhookInactive: false,
                  lastPulledAt: null,
                },
              },
              { headers: corsHeaders },
            )
      }),
    )
    const user = userEvent.setup()
    await renderCard(['events.create'])

    expect(
      await screen.findByText('The registration status could not be read.'),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByText(/5 registrations waiting for Micro Club ID/),
    ).toBeVisible()
  })
})
