import type { ReactNode } from 'react'
import { MobileNav } from '@/shared/components/common/MobileNav'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { McSidebarTrigger } from '@/shared/components/ui/mc-sidebar'

interface DashboardTopBarProps {
  /** Slots filled by the route (the auth feature's AccountMenu, the events feature's breadcrumb), so shared/ never imports a feature. */
  accountMenu: ReactNode
  breadcrumb?: ReactNode
}

export function DashboardTopBar({
  accountMenu,
  breadcrumb,
}: DashboardTopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/90 px-3 backdrop-blur-sm sm:px-4">
      <MobileNav />
      <McSidebarTrigger className="hidden md:inline-flex" />
      <div className="min-w-0 flex-1 px-1">{breadcrumb}</div>
      <ThemeToggle />
      {accountMenu}
    </header>
  )
}
