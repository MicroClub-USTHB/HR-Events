import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CadreLockup, CadreMark } from '@/shared/components/common/CadreMark'

describe('CadreMark', () => {
  it('is an image with a name when given a title', () => {
    render(<CadreMark title="cadre" />)

    expect(screen.getByRole('img', { name: 'cadre' })).toBeInTheDocument()
  })

  it('is decorative without a title', () => {
    const { container } = render(<CadreMark />)

    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(screen.queryByRole('img')).toBeNull()
  })
})

describe('CadreLockup', () => {
  it('shows the wordmark and the endorsement line', () => {
    render(<CadreLockup />)

    expect(screen.getByText('cadre')).toBeVisible()
    expect(screen.getByText('Micro Club · HR')).toBeVisible()
  })

  it('drops the endorsement line when compact', () => {
    render(<CadreLockup compact />)

    expect(screen.queryByText('Micro Club · HR')).toBeNull()
  })
})
