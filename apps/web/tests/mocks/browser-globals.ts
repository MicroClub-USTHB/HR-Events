import { vi } from 'vitest'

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

// Components that read the theme (ThemeToggle) need a Storage and a matchMedia; jsdom provides neither here.
export function stubBrowserGlobals() {
  vi.stubGlobal('localStorage', memoryStorage())
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

export function restoreBrowserGlobals() {
  vi.unstubAllGlobals()
}
