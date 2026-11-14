import type { ReactNode } from 'react'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'

// The public page's own chrome: no sidebar, no dashboard top bar, no session. Only the theme switch is shared.
export function PublicFormShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-border px-4">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between py-3">
          <p className="header-xs text-foreground">HR Event</p>
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 sm:py-10"
      >
        {children}
      </main>
      <footer className="border-t border-border px-4 py-6">
        <p className="paragraph-sm mx-auto w-full max-w-2xl text-muted-foreground">
          Micro Club &middot; HR Event Platform
        </p>
      </footer>
    </div>
  )
}
