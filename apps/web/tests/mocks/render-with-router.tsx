import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { EventPermission } from '@hr-event/contracts'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import McSonner from '@/shared/components/ui/mc-sonner'

interface RenderOptions {
  permissions?: EventPermission[]
}

// Components that render router links need a router: the UI is mounted as the root of a minimal in-memory one,
// with a fresh Query client (no retries), the member's permissions and the toaster the root layout mounts.
export async function renderWithRouter(
  ui: ReactNode,
  { permissions = [] }: RenderOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const rootRoute = createRootRoute({
    component: () => (
      <AccessProvider permissions={permissions}>
        {ui}
        <McSonner />
      </AccessProvider>
    ),
  })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { queryClient, router }
}
