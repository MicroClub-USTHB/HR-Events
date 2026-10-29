import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'

// An in-memory Storage: newer Node versions ship their own global localStorage, which hides jsdom's.
function memoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'clear'> {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    clear: () => values.clear(),
  }
}

const themeButton = () => screen.getByRole('button', { name: /^theme:/i })

describe('ThemeToggle', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.classList.remove('dark')
  })

  it('starts on System and says what the next press does', () => {
    render(<ThemeToggle />)

    expect(themeButton()).toHaveAccessibleName('Theme: System. Switch to Light')
  })

  it('cycles Light, Dark, then back to System, remembering each choice', async () => {
    render(<ThemeToggle />)

    await userEvent.click(themeButton())
    expect(window.localStorage.getItem('theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    await userEvent.click(themeButton())
    expect(window.localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    await userEvent.click(themeButton())
    expect(window.localStorage.getItem('theme')).toBe('auto')
    // System follows the device, which prefers light here.
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(themeButton()).toHaveAccessibleName('Theme: System. Switch to Light')
  })

  it('shows a stored choice', () => {
    window.localStorage.setItem('theme', 'dark')
    render(<ThemeToggle />)

    expect(themeButton()).toHaveAccessibleName('Theme: Dark. Switch to System')
  })
})
