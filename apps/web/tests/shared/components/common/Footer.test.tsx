import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Footer } from '@/shared/components/common/Footer'

describe('Footer', () => {
  it("links to Micro Club's website, email and socials", () => {
    render(<Footer />)

    const nav = screen.getByRole('navigation', { name: 'Micro Club' })
    const href = (name: RegExp) =>
      within(nav).getByRole('link', { name }).getAttribute('href')

    expect(href(/^microclub\.info/)).toBe('https://www.microclub.info/')
    expect(href(/^microclub\.contact@usthb\.edu\.dz/)).toBe(
      'mailto:microclub.contact@usthb.edu.dz',
    )
    expect(href(/^Instagram/)).toBe(
      'https://www.instagram.com/microclub_usthb/',
    )
    expect(href(/^GitHub/)).toBe('https://github.com/MicroClub-USTHB')
  })

  it('opens external links in a new tab and says so, but not the email', () => {
    render(<Footer />)

    const instagram = screen.getByRole('link', { name: /^Instagram/ })
    expect(instagram).toHaveAttribute('target', '_blank')
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer')
    expect(instagram).toHaveTextContent('(opens in a new tab)')

    const email = screen.getByRole('link', { name: /^microclub\.contact@/ })
    expect(email).not.toHaveAttribute('target')
  })
})
