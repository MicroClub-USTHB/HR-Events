import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'

describe('ThemeToggle', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.classList.remove('dark')
  })

  it('switches to dark mode and remembers the choice', async () => {
    render(<ThemeToggle />)

    await userEvent.click(screen.getByRole('button', { name: /change theme/i }))
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: /dark/i }),
    )

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(window.localStorage.getItem('theme')).toBe('dark')
  })

  it('switches back to light mode', async () => {
    render(<ThemeToggle />)
    await userEvent.click(screen.getByRole('button', { name: /change theme/i }))
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: /dark/i }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('menuitemradio')).not.toBeInTheDocument(),
    )
    await userEvent.click(screen.getByRole('button', { name: /change theme/i }))
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: /light/i }),
    )

    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
