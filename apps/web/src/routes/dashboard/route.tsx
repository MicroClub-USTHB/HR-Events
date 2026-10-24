import { Outlet, createFileRoute } from '@tanstack/react-router'
import { AppSidebar } from '@/shared/components/common/AppSidebar'
import { DashboardTopBar } from '@/shared/components/common/DashboardTopBar'
import {
  McSidebarInset,
  McSidebarProvider,
} from '@/shared/components/ui/mc-sidebar'

export const Route = createFileRoute('/dashboard')({
  component: DashboardLayout,
})

// Layout only. The auth guard (beforeLoad) arrives with the auth feature, and nothing under dashboard/ ships before it.
function DashboardLayout() {
  return (
    <McSidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <AppSidebar />
      <McSidebarInset id="main-content">
        <DashboardTopBar />
        <div className="flex-1 p-4 sm:p-6">
          <Outlet />
        </div>
      </McSidebarInset>
    </McSidebarProvider>
  )
}
