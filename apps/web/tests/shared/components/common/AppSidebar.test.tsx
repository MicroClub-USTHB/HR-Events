import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import type { EventPermission } from '@hr-event/contracts'
import { AccessProvider } from '@/shared/components/common/AccessProvider'
import { AppSidebar } from '@/shared/components/common/AppSidebar'
import { McSidebarProvider } from '@/shared/components/ui/mc-sidebar'
import { useSidebarGroupsStore } from '@/shared/stores/sidebar-groups-store'

// The sidebar renders router links and reads the open event from the URL, so it is mounted inside a minimal
// in-memory router with an event route.
let router: ReturnType<typeof createRouter>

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
  const settingsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/dashboard/settings',
  })
  router = createRouter({
    routeTree: rootRoute.addChildren([eventRoute, settingsRoute]),
    history: createMemoryHistory({ initialEntries: [url] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('link', { name: /MC-HR/i })
}

const linkNames = () =>
  screen
    .getAllByRole('link')
    .map((link) => link.textContent)
    .filter((name) => name !== null && !/MC-HR/i.test(name))

// Every group is a drop-down: the buttons that open and close one.
const groupNames = () =>
  screen
    .queryAllByRole('button')
    .filter((button) => button.hasAttribute('aria-expanded'))
    .map((button) => button.textContent)

function expandAll() {
  for (const button of screen.queryAllByRole('button')) {
    if (button.getAttribute('aria-expanded') === 'false') {
      fireEvent.click(button)
    }
  }
}

const EVENT_ID = '0b9b6c1e-4a7e-4a5e-9c7a-1f2d3e4c5b6a'

describe('AppSidebar', () => {
  beforeEach(() => {
    useSidebarGroupsStore.setState({ openById: {} })
  })

  it('shows a check-in volunteer only settings while the check-in screens are hidden', async () => {
    await renderSidebar(['events.checkin'])

    expect(linkNames()).toEqual([])
    expect(groupNames()).toEqual(['Settings'])
  })

  it('shows HR every club area while no event is open', async () => {
    await renderSidebar(['events.create', 'events.responses.read'])

    expect(linkNames()).toEqual(['All events'])
    expect(groupNames()).toEqual(['Settings'])
  })

  it('shows a reviewer events and settings, not check-in', async () => {
    await renderSidebar(['events.review'])

    expect(linkNames()).toEqual(['All events'])
    expect(groupNames()).toEqual(['Settings'])
  })

  it('shows Overview on its own and the other sections in groups, and marks the open one', async () => {
    await renderSidebar(
      ['events.create'],
      `/dashboard/events/${EVENT_ID}?tab=people`,
    )

    // The event's own group held only Overview, so it is a plain link; the rest stay drop-downs, Settings last.
    expect(groupNames()).toEqual([
      'Registration',
      'People',
      'Communication',
      'Settings',
    ])
    expandAll()
    expect(linkNames()).toEqual([
      'Overview',
      'Forms',
      'Workflows',
      'People',
      'Review',
      'Teams',
      'Emails',
      'Discord',
      'Default workflows',
      'Person types',
      'Email templates',
      'Discord layouts',
      'All events',
    ])
    expect(screen.getByRole('link', { name: 'People' })).toHaveAttribute(
      'data-active',
    )
    expect(
      screen.queryByRole('button', { name: 'This event' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Check-in' }),
    ).not.toBeInTheDocument()
  })

  it('keeps the open event sections when the member goes to a settings page', async () => {
    await renderSidebar(['events.create'], `/dashboard/events/${EVENT_ID}`)
    expect(groupNames()).toContain('People')

    await act(async () => {
      await router.navigate({ to: '/dashboard/settings' })
    })

    expect(groupNames()).toEqual([
      'Registration',
      'People',
      'Communication',
      'Settings',
    ])
    expect(linkNames()).toContain('Overview')
  })

  it('keeps every group open when the member opens Settings', async () => {
    await renderSidebar(
      ['events.create'],
      `/dashboard/events/${EVENT_ID}?tab=people`,
    )
    const button = (name: string) =>
      screen
        .getAllByRole('button')
        .find((candidate) => candidate.textContent === name) as HTMLElement
    for (const name of ['Registration', 'People', 'Communication']) {
      expect(button(name)).toHaveAttribute('aria-expanded', 'true')
    }

    // Opening Settings (its drop-down, then one of its pages) must not fold the others.
    fireEvent.click(button('Settings'))
    for (const name of ['Registration', 'People', 'Communication']) {
      expect(button(name)).toHaveAttribute('aria-expanded', 'true')
    }

    await act(async () => {
      await router.navigate({
        to: '/dashboard/settings',
        search: { section: 'types' },
      })
    })

    for (const name of [
      'Registration',
      'People',
      'Communication',
      'Settings',
    ]) {
      expect(button(name)).toHaveAttribute('aria-expanded', 'true')
    }
  })

  it('keeps the groups as the member left them when the whole sidebar is rebuilt', async () => {
    // The dashboard layout becomes a loading skeleton while the session is re-checked, which unmounts the sidebar.
    const url = `/dashboard/events/${EVENT_ID}?tab=people`
    await renderSidebar(['events.create'], url)
    const button = (name: string) =>
      screen
        .getAllByRole('button')
        .find((candidate) => candidate.textContent === name) as HTMLElement
    fireEvent.click(button('Registration'))
    fireEvent.click(button('Settings'))
    expect(button('Registration')).toHaveAttribute('aria-expanded', 'false')
    expect(button('People')).toHaveAttribute('aria-expanded', 'true')

    cleanup()
    await renderSidebar(['events.create'], url)

    expect(button('Registration')).toHaveAttribute('aria-expanded', 'false')
    expect(button('Settings')).toHaveAttribute('aria-expanded', 'true')
    expect(button('People')).toHaveAttribute('aria-expanded', 'true')
  })

  it('hides the people sections from a member who only sends emails', async () => {
    await renderSidebar(['events.email.send'], `/dashboard/events/${EVENT_ID}`)

    expandAll()
    expect(linkNames()).not.toContain('People')
    expect(linkNames()).not.toContain('Review')
    expect(linkNames()).toContain('Emails')
  })
})
