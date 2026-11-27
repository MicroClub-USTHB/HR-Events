import {
  Outlet,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { AccountMenu, meOptions, useMe } from '@/features/auth'
import { EventBreadcrumb, EventSwitcher } from '@/features/events'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import { AppSidebar } from '@/shared/components/common/AppSidebar'
import { DashboardError } from '@/shared/components/common/DashboardError'
import { DashboardSkeleton } from '@/shared/components/common/DashboardSkeleton'
import { DashboardTopBar } from '@/shared/components/common/DashboardTopBar'
import {
  McSidebarInset,
  McSidebarProvider,
} from '@/shared/components/ui/mc-sidebar'
import { dashboardRedirect } from '@/shared/lib/route-access'
import { ApiError } from '@/shared/types'

// The guard for everything under /dashboard: no page renders before the API has confirmed the session and its access.
// fetchQuery, not ensureQueryData: once the cached member is stale the guard waits for fresh permissions.
export const Route = createFileRoute('/dashboard')({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient
      .fetchQuery(meOptions())
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          throw redirect({ to: '/login' })
        }
        if (error instanceof ApiError && error.status === 403) {
          throw redirect({ to: '/no-access' })
        }
        throw error
      })
    const target = dashboardRedirect(location.pathname, user.permissions)
    if (target) {
      throw redirect({ to: target })
    }
  },
  pendingComponent: DashboardSkeleton,
  errorComponent: DashboardErrorBoundary,
  component: DashboardLayout,
})

function DashboardErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <DashboardError error={error} onRetry={() => void router.invalidate()} />
  )
}

function DashboardLayout() {
  const { data: user } = useMe()

  return (
    <AccessProvider permissions={user.permissions}>
      <McSidebarProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <AppSidebar eventSwitcher={<EventSwitcher />} />
        <McSidebarInset id="main-content">
          <DashboardTopBar
            accountMenu={<AccountMenu />}
            breadcrumb={<EventBreadcrumb />}
          />
          <div className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
            <div className="mx-auto w-full max-w-7xl">
              <Outlet />
            </div>
          </div>
        </McSidebarInset>
      </McSidebarProvider>
    </AccessProvider>
  )
}
