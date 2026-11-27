import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatePill } from '@/shared/components/common/StatePill'

describe('StatePill', () => {
  it('shows the word and a decorative dot in the tone colour', () => {
    const { container } = render(<StatePill tone="success">Accepted</StatePill>)

    expect(screen.getByText('Accepted')).toBeVisible()
    const dot = container.querySelector('[data-slot="badge-dot"]')
    expect(dot).toHaveClass('text-success')
    expect(dot).toHaveAttribute('aria-hidden', 'true')
  })
})
