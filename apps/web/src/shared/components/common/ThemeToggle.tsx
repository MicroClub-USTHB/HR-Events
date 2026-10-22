import { useEffect, useSyncExternalStore } from 'react'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  applyThemeMode,
  getServerMode,
  getStoredMode,
  setThemeMode,
  subscribeToThemeMode,
} from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'

const NEXT: Record<ThemeMode, ThemeMode> = {
  light: 'dark',
  dark: 'auto',
  auto: 'light',
}
const LABEL: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  auto: 'Auto',
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(
    subscribeToThemeMode,
    getStoredMode,
    getServerMode,
  )

  useEffect(() => {
    if (mode !== 'auto') {
      return
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyThemeMode('auto')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  return (
    <McButton
      variant="tertiary"
      size="sm"
      onClick={() => setThemeMode(NEXT[mode])}
      aria-label={`Theme: ${LABEL[mode]}. Click to change.`}
    >
      {LABEL[mode]}
    </McButton>
  )
}
