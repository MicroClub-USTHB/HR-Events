import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import EmailComposer from '@/features/email-sending/components/EmailComposer'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import { useCan } from '@/shared/hooks/use-can'

function TestAccessConsumer() {
  const canSend = useCan('events.email.send')
  return <EmailComposer canSend={canSend} />
}

function renderWithProviders(permissions: any[], isLoading = false, error: any = null) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AccessProvider permissions={permissions} isLoading={isLoading} error={error}>
        <TestAccessConsumer />
      </AccessProvider>
    </QueryClientProvider>,
  )
}

describe('Permissions & Log-sender Capabilities', () => {
  it('unauthorized user sees permission required alert and no controls', () => {
    renderWithProviders([])

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/Permission required/i)).toBeInTheDocument()
    // Text is split by <code>, so check separately
    expect(screen.getByText(/events\.email\.send/i)).toBeInTheDocument()

    // No form selects visible
    expect(screen.queryByLabelText(/event/i)).not.toBeInTheDocument()
  })

  it('permission loading does not prematurely grant access', () => {
    renderWithProviders(['events.email.send'], true, null)

    // Even though 'events.email.send' is passed in permissions, isLoading=true must block
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/Permission required/i)).toBeInTheDocument()
  })

  it('displays log-sender warning when capabilities report realProvider=false', async () => {
    server.use(
      http.get('http://localhost:4000/v1/staff/email/capabilities', () => {
        return HttpResponse.json({
          data: { realProvider: false },
        })
      }),
    )

    renderWithProviders(['events.email.send'])

    expect(await screen.findByText(/Log-only email sender active/i)).toBeInTheDocument()
    // The "will not be delivered" text is in a <strong>, so just check key phrases
    expect(screen.getByText(/not configured with a real email provider/i)).toBeInTheDocument()
    expect(screen.getByText(/will not be delivered/i)).toBeInTheDocument()
  })
})
