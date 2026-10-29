import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NoAccessPage } from '@/features/auth'
import { hardRedirect } from '@/shared/lib/hard-redirect'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

// jsdom cannot load another page, so the full page load is observed instead.
vi.mock('@/shared/lib/hard-redirect', () => ({ hardRedirect: vi.fn() }))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NoAccessPage />
    </QueryClientProvider>,
  )
}

describe('NoAccessPage', () => {
  afterEach(() => {
    vi.mocked(hardRedirect).mockClear()
  })

  it('explains who can grant an event role', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: /no access/i }),
    ).toBeVisible()
    expect(
      screen.getByText(/doesn't have a role that gives access/i),
    ).toBeVisible()
    expect(
      screen.getByText(/ask an hr member or a club executive/i),
    ).toBeVisible()
  })

  it('signs out and reloads on the login page', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    await vi.waitFor(() =>
      expect(hardRedirect).toHaveBeenCalledWith('/login?signedOut=true'),
    )
  })

  it('stays on the page and says so when sign-out fails', async () => {
    server.use(
      http.post(`${apiUrl}/v1/staff/auth/logout`, () =>
        HttpResponse.json(
          { message: 'Unavailable' },
          { status: 503, headers: corsHeaders },
        ),
      ),
    )
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sign out failed',
    )
    expect(hardRedirect).not.toHaveBeenCalled()
  })
})
