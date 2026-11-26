import type { ReactNode } from 'react'
import { MobileNav } from '@/shared/components/common/MobileNav'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { McSidebarTrigger } from '@/shared/components/ui/mc-sidebar'

interface DashboardTopBarProps {
  /** Slot filled by the route (the auth feature's AccountMenu), so shared/ never imports a feature. */
  accountMenu: ReactNode
}

export function DashboardTopBar({ accountMenu }: DashboardTopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground sm:px-4">
      <MobileNav />
      <McSidebarTrigger className="hidden md:inline-flex" />
      <div className="flex-1" />
      <ThemeToggle />
      {accountMenu}
    </header>
  )
}
