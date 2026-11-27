import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { LandingAccess } from '@/shared/components/common/LandingAccess'
import { LandingFeatures } from '@/shared/components/common/LandingFeatures'
import { LandingFlow } from '@/shared/components/common/LandingFlow'
import { LandingHero } from '@/shared/components/common/LandingHero'
import { LandingTour } from '@/shared/components/common/LandingTour'
import { renderWithRouter } from '../../../mocks/render-with-router'

describe('LandingHero', () => {
  it('names the product and leads to the sign-in and to how it works', async () => {
    await renderWithRouter(<LandingHero />)

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Every event, from registration to check-in.',
      }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Sign in with Micro Club' }),
    ).toHaveAttribute('href', '/login')
    expect(
      screen.getByRole('link', { name: 'See how it works' }),
    ).toHaveAttribute('href', '#how-it-works')
  })

  it('shows the example overview as one captioned figure', async () => {
    await renderWithRouter(<LandingHero />)

    expect(
      await screen.findByRole('figure', { name: /An example event overview/ }),
    ).toBeVisible()
  })
})

describe('LandingFlow', () => {
  it('lists the four steps of an event in order, under the anchor the hero links to', () => {
    const { container } = render(<LandingFlow />)

    expect(container.querySelector('#how-it-works')).not.toBeNull()
    const steps = within(screen.getByRole('list')).getAllByRole('heading', {
      level: 3,
    })
    expect(steps.map((step) => step.textContent)).toEqual([
      'Publish the forms',
      'Collect the registrations',
      'Review every person',
      'Email and check in',
    ])
  })
})

describe('LandingFeatures', () => {
  it('describes each area of the dashboard', () => {
    render(<LandingFeatures />)

    expect(
      within(screen.getByRole('list')).getAllByRole('listitem'),
    ).toHaveLength(6)
    expect(screen.getByRole('heading', { name: 'Workflows' })).toBeVisible()
  })
})

describe('LandingAccess', () => {
  it('explains access and links to the sign-in', async () => {
    await renderWithRouter(<LandingAccess />)

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: "Built on MCID, for the club's staff",
      }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Sign in with Micro Club' }),
    ).toHaveAttribute('href', '/login')
  })
})

describe('LandingTour', () => {
  it('switches between pictures of the dashboard, each described in words', async () => {
    render(<LandingTour />)

    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByText(/opens on its headcount/)).toBeVisible()

    await userEvent.click(screen.getByRole('tab', { name: 'Check-in' }))

    expect(screen.getByRole('tab', { name: 'Check-in' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByText(/scan the QR code/)).toBeVisible()
    expect(screen.queryByText(/opens on its headcount/)).not.toBeInTheDocument()
  })
})
