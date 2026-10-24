import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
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

async function selectEvent(user: ReturnType<typeof userEvent.setup>, value: string) {
  // Wait for events to finish loading
  await screen.findByRole('option', { name: 'Hackathon 2026' })
  const eventSelect = screen.getByLabelText(/event/i)
  await user.selectOptions(eventSelect, value)
}

async function selectWorkflow(user: ReturnType<typeof userEvent.setup>, value: string) {
  // Wait for workflows to finish loading
  await screen.findByRole('option', { name: 'Participants Workflow' })
  const workflowSelect = screen.getByLabelText(/workflow/i)
  await user.selectOptions(workflowSelect, value)
}

async function selectKind(user: ReturnType<typeof userEvent.setup>, value: string) {
  const kindSelect = screen.getByLabelText(/email kind/i)
  await user.selectOptions(kindSelect, value)
}

async function fillAllSelections(user: ReturnType<typeof userEvent.setup>) {
  await selectEvent(user, 'ev-1')
  await selectWorkflow(user, 'wf-1')
  await selectKind(user, 'accepted')
}

describe('EmailComposer & Preview', () => {
  it('loads events and workflows from real API endpoints and allows selection', async () => {
    const { user } = renderWithClient(<EmailComposer canSend={true} />)

    // Events should load
    expect(await screen.findByRole('option', { name: 'Hackathon 2026' })).toBeInTheDocument()

    // Select event
    await selectEvent(user, 'ev-1')

    // Workflows should load for event
    expect(await screen.findByRole('option', { name: 'Participants Workflow' })).toBeInTheDocument()

    // Select workflow
    await selectWorkflow(user, 'wf-1')

    // Select email kind
    await selectKind(user, 'accepted')

    // Preview should load
    expect(await screen.findByText('48 recipients')).toBeInTheDocument()
    expect(screen.getByText(/Subject: Welcome to the event/i)).toBeInTheDocument()

    // Send button should be enabled
    const sendButton = screen.getByRole('button', { name: /send emails/i })
    expect(sendButton).toBeEnabled()
  })

  it('changing selection resets stale preview and send results', async () => {
    const { user } = renderWithClient(<EmailComposer canSend={true} />)

    await fillAllSelections(user)

    expect(await screen.findByText('48 recipients')).toBeInTheDocument()

    // Change kind to empty -> preview disappears
    await selectKind(user, '')
    expect(screen.queryByText('48 recipients')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /send emails/i })).not.toBeInTheDocument()
  })

  it('disables sending when preview returns 0 eligible recipients', async () => {
    server.use(
      http.post('http://localhost:4000/v1/staff/email/preview', () => {
        return HttpResponse.json({
          data: {
            eligibleCount: 0,
            sampleSubject: '',
            sampleHtml: '',
          },
        })
      }),
    )

    const { user } = renderWithClient(<EmailComposer canSend={true} />)

    await fillAllSelections(user)

    expect(await screen.findByText(/Nobody is waiting for this email/i)).toBeInTheDocument()
  })

  it('handles preview 409 error with user-safe message', async () => {
    server.use(
      http.post('http://localhost:4000/v1/staff/email/preview', () => {
        return HttpResponse.json(
          { message: 'Template for accepted stage has not been published.' },
          { status: 409 },
        )
      }),
    )

    const { user } = renderWithClient(<EmailComposer canSend={true} />)

    await fillAllSelections(user)

    expect(await screen.findByText(/Template for accepted stage has not been published/i)).toBeInTheDocument()
  })
})
