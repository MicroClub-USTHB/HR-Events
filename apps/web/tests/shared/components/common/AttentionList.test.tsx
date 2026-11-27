import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AttentionList } from '@/shared/components/common/AttentionList'

describe('AttentionList', () => {
  it('lists only what has a count and opens it', async () => {
    const onOpen = vi.fn()
    render(
      <AttentionList
        items={[
          { key: 'a', count: 38, label: 'responses waiting', onOpen },
          { key: 'b', count: 0, label: 'mismatches', onOpen: vi.fn() },
        ]}
      />,
    )

    expect(screen.queryByText('mismatches')).not.toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: '38 responses waiting' }),
    )
    expect(onOpen).toHaveBeenCalled()
  })

  it('says when nothing waits', () => {
    render(<AttentionList items={[]} />)

    expect(
      screen.getByText('Nothing is waiting on HR right now.'),
    ).toBeVisible()
  })
})
