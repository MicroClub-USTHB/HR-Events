import type { EventPermission } from '@hr-event/contracts'

// Permissions per dashboard area: holding any one of them opens it. An area missing here is denied to everyone.
// The server enforces every action; this map only decides which screens a member is shown.
// events.templates.manage opens no area yet (open owner decision), so a member holding only it lands on /no-access.
export const ROUTE_ACCESS = {
  '/dashboard/events': [
    'events.create',
    'events.responses.read',
    'events.review',
    'events.email.send',
  ],
  '/dashboard/check-in': ['events.checkin', 'events.create'],
  // Every member who opens another area reads the club-wide lists here; only events.create changes them.
  '/dashboard/settings': [
    'events.create',
    'events.responses.read',
    'events.review',
    'events.email.send',
    'events.checkin',
  ],
} as const satisfies Record<string, readonly EventPermission[]>

export type DashboardArea = keyof typeof ROUTE_ACCESS

const isArea = (path: string): path is DashboardArea => path in ROUTE_ACCESS

const AREAS = Object.keys(ROUTE_ACCESS).filter(isArea)

/** The area a path belongs to: the area itself or any page below it. */
export function findArea(pathname: string): DashboardArea | undefined {
  return AREAS.find(
    (area) => pathname === area || pathname.startsWith(`${area}/`),
  )
}

export function canOpen(
  pathname: string,
  permissions: readonly EventPermission[],
): boolean {
  const area = findArea(pathname)
  if (!area) {
    return false
  }
  const allowed: readonly EventPermission[] = ROUTE_ACCESS[area]
  return allowed.some((permission) => permissions.includes(permission))
}

/** Where to send a member who opened an area they cannot use, or who landed on /dashboard. */
export function firstOpenArea(
  permissions: readonly EventPermission[],
): DashboardArea | undefined {
  return AREAS.find((area) => canOpen(area, permissions))
}

/** The dashboard guard's decision: undefined lets the page open, otherwise the path to redirect to. */
export function dashboardRedirect(
  pathname: string,
  permissions: readonly EventPermission[],
): DashboardArea | '/no-access' | undefined {
  if (canOpen(pathname, permissions)) {
    return undefined
  }
  return firstOpenArea(permissions) ?? '/no-access'
}
