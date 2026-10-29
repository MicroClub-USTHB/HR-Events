import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from '@/shared/components/common/EmptyState'

describe('EmptyState', () => {
  it('announces the title and explains it', () => {
    render(
      <EmptyState title="No events yet" description="Create the first one." />,
    )

    expect(screen.getByRole('status')).toHaveTextContent('No events yet')
    expect(screen.getByText('Create the first one.')).toBeVisible()
  })

  it('offers the next step', () => {
    render(
      <EmptyState
        title="No events match"
        action={<button type="button">Clear filters</button>}
      />,
    )

    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeVisible()
  })
})
