import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pager } from '@/shared/components/common/Pager'

const unit = { one: 'person', other: 'people' }

describe('Pager', () => {
  it('shows the page, the page count and the total in the given unit', () => {
    render(
      <Pager
        page={2}
        pageSize={20}
        total={45}
        unit={unit}
        onPageChange={vi.fn()}
      />,
    )

    expect(screen.getByText('Page 2 of 3 · 45 people')).toBeVisible()
  })

  it('uses the singular for one item and disables both ends', () => {
    render(
      <Pager
        page={1}
        pageSize={20}
        total={1}
        unit={unit}
        onPageChange={vi.fn()}
      />,
    )

    expect(screen.getByText('Page 1 of 1 · 1 person')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })

  it('asks for the next and the previous page', async () => {
    const onPageChange = vi.fn()
    render(
      <Pager
        page={2}
        pageSize={20}
        total={45}
        unit={unit}
        onPageChange={onPageChange}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(onPageChange.mock.calls).toEqual([[3], [1]])
  })
})
