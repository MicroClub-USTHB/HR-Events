import { MobileNav } from '@/shared/components/common/MobileNav'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { UserMenu } from '@/shared/components/common/UserMenu'
import { McSidebarTrigger } from '@/shared/components/ui/mc-sidebar'

export function DashboardTopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-3 sm:px-4">
      <MobileNav />
      <McSidebarTrigger className="hidden md:inline-flex" />
      <div className="flex-1" />
      <ThemeToggle />
      <UserMenu />
    </header>
  )
}
