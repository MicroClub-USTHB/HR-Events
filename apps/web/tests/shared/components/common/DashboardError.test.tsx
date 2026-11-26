import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DashboardError } from '@/shared/components/common/DashboardError'
import { ApiError } from '@/shared/types'

describe('DashboardError', () => {
  it('explains a sign-in outage and never offers to sign in again', () => {
    render(
      <DashboardError
        error={new ApiError(503, 'Service unavailable')}
        onRetry={() => {}}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(/sign-in.*unavailable/i)
    expect(screen.queryByText(/sign in again/i)).not.toBeInTheDocument()
  })

  it('explains a lost connection', () => {
    render(
      <DashboardError
        error={new ApiError(0, 'Network Error')}
        onRetry={() => {}}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(/cannot be reached/i)
  })

  it('retries when the button is pressed', async () => {
    const onRetry = vi.fn()
    render(<DashboardError error={new Error('boom')} onRetry={onRetry} />)

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })
})
