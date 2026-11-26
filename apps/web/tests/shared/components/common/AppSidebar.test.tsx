import { render, screen } from '@testing-library/react'
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import type { EventPermission } from '@hr-event/contracts'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import { AppSidebar } from '@/shared/components/common/AppSidebar'
import { McSidebarProvider } from '@/shared/components/ui/mc-sidebar'

// The sidebar renders router links and reads the open event from the URL, so it is mounted inside a minimal
// in-memory router with an event route.
async function renderSidebar(permissions: EventPermission[], url = '/') {
  const rootRoute = createRootRoute({
    component: () => (
      <AccessProvider permissions={permissions}>
        <McSidebarProvider>
          <AppSidebar />
          <Outlet />
        </McSidebarProvider>
      </AccessProvider>
    ),
  })
  const eventRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/dashboard/events/$eventId',
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([eventRoute]),
    history: createMemoryHistory({ initialEntries: [url] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('link', { name: /cadre/i })
}

const linkNames = () =>
  screen
    .getAllByRole('link')
    .map((link) => link.textContent)
    .filter((name) => name !== null && !/cadre/i.test(name))

const EVENT_ID = '0b9b6c1e-4a7e-4a5e-9c7a-1f2d3e4c5b6a'

describe('AppSidebar', () => {
  it('shows a check-in volunteer check-in and settings, not events', async () => {
    await renderSidebar(['events.checkin'])

    expect(linkNames()).toEqual(['Check-in', 'Settings'])
  })

  it('shows HR every club area while no event is open', async () => {
    await renderSidebar(['events.create', 'events.responses.read'])

    expect(linkNames()).toEqual(['All events', 'Check-in', 'Settings'])
  })

  it('shows a reviewer events and settings, not check-in', async () => {
    await renderSidebar(['events.review'])

    expect(linkNames()).toEqual(['All events', 'Settings'])
  })

  it('lists the open event sections, with check-in among them, and marks the open one', async () => {
    await renderSidebar(
      ['events.create'],
      `/dashboard/events/${EVENT_ID}?tab=people`,
    )

    expect(linkNames()).toEqual([
      'Overview',
      'People',
      'Review',
      'Teams',
      'Check-in',
      'Forms',
      'Emails',
      'Workflows',
      'Discord',
      'All events',
      'Settings',
    ])
    expect(screen.getByRole('link', { name: 'People' })).toHaveAttribute(
      'data-active',
    )
    expect(screen.getByRole('link', { name: 'Check-in' })).toHaveAttribute(
      'href',
      `/dashboard/check-in?eventId=${EVENT_ID}`,
    )
  })

  it('hides the people sections from a member who only sends emails', async () => {
    await renderSidebar(['events.email.send'], `/dashboard/events/${EVENT_ID}`)

    expect(linkNames()).not.toContain('People')
    expect(linkNames()).not.toContain('Review')
    expect(linkNames()).toContain('Emails')
  })
})
