import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { PageHeader } from '@/shared/components/common/PageHeader'

describe('PageHeader', () => {
  it('names the page with its area, description and actions', () => {
    render(
      <PageHeader
        eyebrow="Workspace"
        title="Events"
        description="Every club event."
        actions={<button type="button">New event</button>}
      />,
    )

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Events',
    )
    expect(screen.getByText('Workspace')).toBeVisible()
    expect(screen.getByText('Every club event.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'New event' })).toBeVisible()
  })

  it('lets a page move focus to its heading only when it asks to', () => {
    const titleRef = createRef<HTMLHeadingElement>()
    const { rerender } = render(<PageHeader title="Hackathon" />)
    expect(screen.getByRole('heading')).not.toHaveAttribute('tabindex')

    rerender(<PageHeader title="Hackathon" titleRef={titleRef} />)
    titleRef.current?.focus()
    expect(screen.getByRole('heading')).toHaveFocus()
  })
})
