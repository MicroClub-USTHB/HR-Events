import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ReviewHistoryList } from '@/features/review/components/ReviewHistoryList'
import { apiUrl, corsHeaders } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

function renderWithClient(ui: ReactNode) {
  const queryClient = createTestQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  )
}

describe('ReviewHistoryList', () => {
  it('renders history decisions in the table', async () => {
    renderWithClient(
      <ReviewHistoryList
        eventId={eventId}
        filters={{ page: 1, pageSize: 20 }}
        onFiltersChange={vi.fn()}
      />,
    )

    expect(await screen.findByText('Accepted')).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByText('Approved for developer track')).toBeInTheDocument()
    expect(screen.getByText('112233445566778899')).toBeInTheDocument()
  })

  it('renders empty state when history is empty', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/review/list`, () =>
        HttpResponse.json(
          {
            data: [],
            total: 0,
            page: 1,
            pageSize: 20,
          },
          { headers: corsHeaders },
        ),
      ),
    )

    renderWithClient(
      <ReviewHistoryList
        eventId={eventId}
        filters={{ page: 1, pageSize: 20 }}
        onFiltersChange={vi.fn()}
      />,
    )

    expect(
      await screen.findByText('No decisions recorded yet'),
    ).toBeInTheDocument()
  })

  it('renders error and retry button on API failure', async () => {
    server.use(
      http.get(`${apiUrl}/v1/staff/review/list`, () =>
        HttpResponse.json(
          { status: 'error', message: 'Failed to load history' },
          { status: 500, headers: corsHeaders },
        ),
      ),
    )

    renderWithClient(
      <ReviewHistoryList
        eventId={eventId}
        filters={{ page: 1, pageSize: 20 }}
        onFiltersChange={vi.fn()}
      />,
    )

    expect(
      await screen.findByText('Review history could not be loaded'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})
