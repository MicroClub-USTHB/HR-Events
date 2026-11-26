import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'

function renderDialog(props: { isPending?: boolean; error?: string } = {}) {
  const onConfirm = vi.fn()
  const onOpenChange = vi.fn()
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Archive “Hackathon”?"
      description="It can no longer be edited."
      confirmLabel="Archive"
      onConfirm={onConfirm}
      {...props}
    />,
  )
  return { onConfirm, onOpenChange }
}

describe('ConfirmDialog', () => {
  it('names the action and what will be lost', () => {
    renderDialog()

    expect(screen.getByRole('alertdialog')).toHaveAccessibleName(
      'Archive “Hackathon”?',
    )
    expect(screen.getByText('It can no longer be edited.')).toBeVisible()
  })

  it('confirms, or cancels without confirming', async () => {
    const { onConfirm, onOpenChange } = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Archive' }))
    expect(onConfirm).toHaveBeenCalledOnce()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('waits while the action runs and explains a failure', () => {
    renderDialog({ isPending: true, error: 'The server cannot be reached.' })

    expect(screen.getByRole('button', { name: 'Working…' })).toBeDisabled()
    expect(screen.getByText('The server cannot be reached.')).toBeVisible()
  })

  it('cannot be closed while the action runs', async () => {
    const { onOpenChange } = renderDialog({ isPending: true })

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
