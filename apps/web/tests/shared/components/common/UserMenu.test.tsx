import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UserMenu } from '@/shared/components/common/UserMenu'

describe('UserMenu', () => {
  it('opens the account menu without Base UI errors', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<UserMenu displayName="Sara B." onSignOut={() => {}} />)

    await userEvent.click(screen.getByRole('button', { name: /account menu/i }))

    expect(await screen.findByText('Sara B.')).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Sign out' }),
    ).toBeInTheDocument()
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it('names the member on the trigger for screen readers', () => {
    render(<UserMenu displayName="Sara B." onSignOut={() => {}} />)

    expect(
      screen.getByRole('button', { name: 'Open account menu for Sara B.' }),
    ).toBeVisible()
  })

  it('signs out from the menu', async () => {
    const onSignOut = vi.fn()
    render(<UserMenu displayName="Sara B." onSignOut={onSignOut} />)

    await userEvent.click(screen.getByRole('button', { name: /account menu/i }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    )

    expect(onSignOut).toHaveBeenCalledOnce()
  })

  it('keeps the menu open after sign-out is clicked, so a failure stays visible', async () => {
    render(<UserMenu displayName="Sara B." onSignOut={() => {}} />)

    await userEvent.click(screen.getByRole('button', { name: /account menu/i }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    )

    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeVisible()
  })

  it('offers a retry when sign-out failed', async () => {
    render(
      <UserMenu displayName="Sara B." onSignOut={() => {}} signOutFailed />,
    )

    await userEvent.click(screen.getByRole('button', { name: /account menu/i }))

    expect(
      await screen.findByRole('menuitem', { name: 'Sign out failed, retry' }),
    ).toBeInTheDocument()
  })
})
