import { describe, it, expect } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import EmailComposer from '@/features/email-sending/components/EmailComposer'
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

async function fillAllSelections(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('option', { name: 'Hackathon 2026' })
  await user.selectOptions(screen.getByLabelText(/event/i), 'ev-1')
  await screen.findByRole('option', { name: 'Participants Workflow' })
  await user.selectOptions(screen.getByLabelText(/workflow/i), 'wf-1')
  await user.selectOptions(screen.getByLabelText(/email kind/i), 'accepted')
}

describe('Send Confirmation Flow', () => {
  it('opens confirmation modal, displays recipient count, and allows cancel', async () => {
    let sendCalls = 0
    server.use(
      http.post('http://localhost:4000/v1/staff/email/send', () => {
        sendCalls++
        return HttpResponse.json(
          {
            data: { queued: 48, alreadySent: 2, skippedStaff: 0 },
          },
          { status: 202 },
        )
      }),
    )

    const { user } = renderWithClient(<EmailComposer canSend={true} />)

    await fillAllSelections(user)

    // Wait for preview to load
    await screen.findByText('48 recipients')

    const sendBtn = screen.getByRole('button', { name: /send emails/i })
    await user.click(sendBtn)

    // Confirmation dialog appears
    expect(screen.getByRole('heading', { name: /confirm email send/i })).toBeInTheDocument()
    expect(screen.getByText(/You are about to send/i)).toBeInTheDocument()

    // Click Cancel
    const cancelBtn = screen.getByRole('button', { name: /cancel/i })
    await user.click(cancelBtn)

    // No request should have been sent
    expect(sendCalls).toBe(0)
  })

  it('confirming sends the request and displays queued result summary', async () => {
    let capturedBody: any = null
    server.use(
      http.post('http://localhost:4000/v1/staff/email/send', async ({ request }) => {
        capturedBody = await request.json()
        return HttpResponse.json(
          {
            data: { queued: 48, alreadySent: 2, skippedStaff: 1 },
          },
          { status: 202 },
        )
      }),
    )

    const { user } = renderWithClient(<EmailComposer canSend={true} />)

    await fillAllSelections(user)

    // Wait for preview
    await screen.findByText('48 recipients')

    const sendBtn = screen.getByRole('button', { name: /send emails/i })
    await user.click(sendBtn)

    const confirmBtn = screen.getByRole('button', { name: /confirm & send/i })
    await user.click(confirmBtn)

    // Request sent with correct payload
    await waitFor(() => {
      expect(capturedBody).toEqual({
        eventId: 'ev-1',
        workflowId: 'wf-1',
        kind: 'accepted',
      })
    })

    // Result banner renders queued info
    expect(await screen.findByText(/48 email/i)).toBeInTheDocument()
    expect(screen.getByText(/2 already sent/i)).toBeInTheDocument()
    expect(screen.getByText(/1 staff skipped/i)).toBeInTheDocument()
  })
})
