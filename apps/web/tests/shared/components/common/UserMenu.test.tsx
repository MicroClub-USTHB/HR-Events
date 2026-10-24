import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UserMenu } from '@/shared/components/common/UserMenu'

describe('UserMenu', () => {
  it('opens the account menu without Base UI errors', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<UserMenu />)

    await userEvent.click(screen.getByRole('button', { name: /account menu/i }))

    expect(await screen.findByText('Account')).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Sign out' }),
    ).toBeInTheDocument()
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })
})
