import { useEffect, useSyncExternalStore } from 'react'
import { Moon, Sun, SunMoon } from 'lucide-react'
import {
  McDropdownMenu,
  McDropdownMenuContent,
  McDropdownMenuRadioGroup,
  McDropdownMenuRadioItem,
  McDropdownMenuTrigger,
} from '@/shared/components/ui/mc-dropdown-menu'
import {
  applyThemeMode,
  getServerMode,
  getStoredMode,
  isThemeMode,
  setThemeMode,
  subscribeToThemeMode,
} from '@/shared/lib/theme'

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
    <McDropdownMenu>
      <McDropdownMenuTrigger
        aria-label="Change theme"
        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Sun className="size-5 dark:hidden" aria-hidden="true" />
        <Moon className="hidden size-5 dark:block" aria-hidden="true" />
      </McDropdownMenuTrigger>
      <McDropdownMenuContent align="end">
        <McDropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => {
            if (isThemeMode(value)) {
              setThemeMode(value)
            }
          }}
        >
          <McDropdownMenuRadioItem value="light" closeOnClick>
            <Sun aria-hidden="true" />
            Light
          </McDropdownMenuRadioItem>
          <McDropdownMenuRadioItem value="dark" closeOnClick>
            <Moon aria-hidden="true" />
            Dark
          </McDropdownMenuRadioItem>
          <McDropdownMenuRadioItem value="auto" closeOnClick>
            <SunMoon aria-hidden="true" />
            System
          </McDropdownMenuRadioItem>
        </McDropdownMenuRadioGroup>
      </McDropdownMenuContent>
    </McDropdownMenu>
  )
}
