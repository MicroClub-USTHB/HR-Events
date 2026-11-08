import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EventStatusBadge } from '@/features/events/components/EventStatusBadge'

describe('EventStatusBadge', () => {
  it('says Active with a dot that is decoration only', () => {
    const { container } = render(<EventStatusBadge archived={false} />)
    expect(screen.getByText('Active')).toBeVisible()
    expect(container.querySelector('[data-slot="badge-dot"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('says Archived without a dot', () => {
    const { container } = render(<EventStatusBadge archived />)
    expect(screen.getByText('Archived')).toBeVisible()
    expect(container.querySelector('[data-slot="badge-dot"]')).toBeNull()
  })
})
