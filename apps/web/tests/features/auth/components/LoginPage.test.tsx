import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoginPage } from '@/features/auth'

describe('LoginPage', () => {
  it('links to the API login route', () => {
    render(<LoginPage />)

    expect(
      screen.getByRole('link', { name: 'Login with Micro Club' }),
    ).toHaveAttribute('href', 'http://localhost:4000/v1/public/auth/login')
  })

  it('has one page heading', () => {
    render(<LoginPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Sign in to HR Event' }),
    ).toBeVisible()
  })

  it('confirms a sign-out only when asked to', () => {
    const { rerender } = render(<LoginPage />)
    expect(screen.queryByText('You have signed out.')).not.toBeInTheDocument()

    rerender(<LoginPage signedOut />)
    expect(screen.getByRole('alert')).toHaveTextContent('You have signed out.')
  })
})
