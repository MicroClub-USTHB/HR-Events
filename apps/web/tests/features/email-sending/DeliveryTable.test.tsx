import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import DeliveryTable from '@/features/email-sending/components/DeliveryTable'
import type { ReactNode } from 'react'

function renderWithClient(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return {
    user: userEvent.setup(),
    ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>),
  }
}

describe('DeliveryTable & Resend', () => {
  it('renders records with recipient, kind, status badge, attempts, error and timestamp', async () => {
    renderWithClient(<DeliveryTable eventId="ev-1" kind="accepted" canSend={true} />)

    expect(await screen.findByText('Alex Smith')).toBeInTheDocument()
    expect(screen.getByText('alex@example.com')).toBeInTheDocument()
    expect(screen.getByText('Bob Jones')).toBeInTheDocument()
    expect(screen.getByText('SMTP connection timeout')).toBeInTheDocument()

    // Status badges via aria-label (avoids collision with filter options)
    const table = screen.getByRole('table')
    expect(within(table).getByLabelText('Delivery status: Sent')).toBeInTheDocument()
    expect(within(table).getByLabelText('Delivery status: Failed')).toBeInTheDocument()
    expect(within(table).getByLabelText('Delivery status: Pending')).toBeInTheDocument()
  })

  it('filters by status', async () => {
    const { user } = renderWithClient(
      <DeliveryTable eventId="ev-1" kind="accepted" canSend={true} />,
    )

    expect(await screen.findByText('Alex Smith')).toBeInTheDocument()

    const filterSelect = screen.getByLabelText(/filter by status/i)
    await user.selectOptions(filterSelect, 'failed')

    expect(await screen.findByText('Bob Jones')).toBeInTheDocument()
    expect(screen.queryByText('Alex Smith')).not.toBeInTheDocument()
    expect(screen.queryByText('Charlie Brown')).not.toBeInTheDocument()
  })

  it('allows individual resend of failed deliveries', async () => {
    let resentId = ''
    server.use(
      http.post('http://localhost:4000/v1/staff/email/resend/:id', ({ params }) => {
        resentId = String(params.id)
        return HttpResponse.json({ data: { resent: 1, skipped: 0 } })
      }),
    )

    const { user } = renderWithClient(
      <DeliveryTable eventId="ev-1" kind="accepted" canSend={true} />,
    )

    // Resend button should only exist for Bob Jones (failed)
    const resendBtn = await screen.findByRole('button', { name: /resend email to bob jones/i })
    expect(resendBtn).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /resend email to alex/i })).not.toBeInTheDocument()

    await user.click(resendBtn)
    await screen.findByText('Alex Smith') // wait for refetch
    expect(resentId).toBe('del-2')
  })

  it('allows bulk resend failed scoped to event and kind', async () => {
    let bulkReq: any = null
    server.use(
      http.post('http://localhost:4000/v1/staff/email/resend-failed', async ({ request }) => {
        bulkReq = await request.json()
        return HttpResponse.json({ data: { resent: 1, skipped: 0 } })
      }),
    )

    const { user } = renderWithClient(
      <DeliveryTable eventId="ev-1" kind="accepted" canSend={true} />,
    )

    const bulkBtn = await screen.findByRole('button', { name: /resend 1 failed/i })
    await user.click(bulkBtn)

    // Opens confirmation dialog
    expect(screen.getByRole('heading', { name: /confirm email send/i })).toBeInTheDocument()
    const confirmBtn = screen.getByRole('button', { name: /confirm & send/i })
    await user.click(confirmBtn)

    await screen.findByText(/1 re-queued/i)
    expect(bulkReq).toEqual({
      eventId: 'ev-1',
      kind: 'accepted',
    })
  })

  it('renders "Nobody is waiting for this email" when empty', async () => {
    server.use(
      http.get('http://localhost:4000/v1/staff/email/list', () => {
        return HttpResponse.json({ data: [] })
      }),
    )

    renderWithClient(<DeliveryTable eventId="ev-1" kind="accepted" canSend={true} />)

    expect(await screen.findByText('Nobody is waiting for this email')).toBeInTheDocument()
  })
})
