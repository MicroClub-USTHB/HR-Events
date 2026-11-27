import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BrandLockup, BrandMark } from '@/shared/components/common/BrandMark'

describe('BrandMark', () => {
  it('is an image with a name when given a title', () => {
    render(<BrandMark title="MC-HR" />)

    expect(screen.getByRole('img', { name: 'MC-HR' })).toBeInTheDocument()
  })

  it('is decorative without a title', () => {
    const { container } = render(<BrandMark />)

    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(screen.queryByRole('img')).toBeNull()
  })
})

describe('BrandLockup', () => {
  it('shows the wordmark and the endorsement line', () => {
    render(<BrandLockup />)

    expect(screen.getByText('MC-HR')).toBeVisible()
    expect(screen.getByText('Micro Club · HR')).toBeVisible()
  })

  it('drops the endorsement line when compact', () => {
    render(<BrandLockup compact />)

    expect(screen.queryByText('Micro Club · HR')).toBeNull()
  })
})
