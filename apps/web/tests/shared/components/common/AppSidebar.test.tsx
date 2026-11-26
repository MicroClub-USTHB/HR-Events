import { render, screen } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import type { EventPermission } from '@hr-event/contracts'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import { AppSidebar } from '@/shared/components/common/AppSidebar'
import { McSidebarProvider } from '@/shared/components/ui/mc-sidebar'

// The sidebar renders router links, so it is mounted inside a minimal in-memory router.
async function renderSidebar(permissions: EventPermission[]) {
  const rootRoute = createRootRoute({
    component: () => (
      <AccessProvider permissions={permissions}>
        <McSidebarProvider>
          <AppSidebar />
        </McSidebarProvider>
      </AccessProvider>
    ),
  })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('link', { name: /hr event/i })
}

const linkNames = () =>
  screen
    .getAllByRole('link')
    .map((link) => link.textContent)
    .filter((name) => name !== null && !/hr event/i.test(name))

describe('AppSidebar', () => {
  it('shows a check-in volunteer check-in and settings, not events', async () => {
    await renderSidebar(['events.checkin'])

    expect(linkNames()).toEqual(['Check-in', 'Settings'])
  })

  it('shows HR every area', async () => {
    await renderSidebar(['events.create', 'events.responses.read'])

    expect(linkNames()).toEqual(['Events', 'Check-in', 'Settings'])
  })

  it('shows a reviewer events and settings, not check-in', async () => {
    await renderSidebar(['events.review'])

    expect(linkNames()).toEqual(['Events', 'Settings'])
  })
})
