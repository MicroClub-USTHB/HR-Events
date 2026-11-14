import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { OutboxStatus } from '@/features/submissions'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const formId = '5e0a1b2c-0000-4000-8000-000000000001'
const statusPath = `${apiUrl}/v1/staff/submission/status/${formId}`

function serveStatus(waitingCount: number, webhookInactive = false) {
  server.use(
    http.get(statusPath, () =>
      HttpResponse.json(
        {
          data: {
            formId,
            waitingCount,
            lastError: null,
            webhookInactive,
          },
        },
        { headers: corsHeaders },
      ),
    ),
  )
}

const renderStatus = (permissions: ('events.create' | 'events.review')[]) =>
  renderWithRouter(<OutboxStatus formId={formId} />, { permissions })

describe('OutboxStatus', () => {
  it('shows how many registrations are waiting for MCID', async () => {
    serveStatus(2)
    await renderStatus(['events.create'])

    expect(
      await screen.findByText(/2 registrations waiting for Micro Club ID/),
    ).toBeVisible()
  })

  it('says when nothing is waiting', async () => {
    serveStatus(0)
    await renderStatus(['events.create'])

    expect(await screen.findByText(/No registration is waiting/)).toBeVisible()
  })

  it('warns when the form webhook is inactive', async () => {
    serveStatus(1, true)
    await renderStatus(['events.create'])

    expect(
      await screen.findByText(/The form's MCID webhook is inactive/),
    ).toBeVisible()
  })

  it('is not read by a member without events.create', async () => {
    serveStatus(3)
    await renderStatus(['events.review'])

    expect(
      screen.queryByRole('region', { name: 'Registration queue' }),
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
    await renderStatus(['events.create'])

    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Registration queue' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('keeps the last count when a refresh fails', async () => {
    serveStatus(2)
    const user = userEvent.setup()
    await renderStatus(['events.create'])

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
      await screen.findByText(/The count could not be refreshed/),
    ).toBeVisible()
    expect(
      screen.getByText(/2 registrations waiting for Micro Club ID/),
    ).toBeVisible()
  })

  it('offers a retry when the queue cannot be read', async () => {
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
                },
              },
              { headers: corsHeaders },
            )
      }),
    )
    const user = userEvent.setup()
    await renderStatus(['events.create'])

    expect(
      await screen.findByText('The registration queue could not be read.'),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByText(/5 registrations waiting for Micro Club ID/),
    ).toBeVisible()
  })
})
