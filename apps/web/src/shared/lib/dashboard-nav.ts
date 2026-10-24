import { CalendarDays, ScanLine, Settings } from 'lucide-react'

/** Global areas of the dashboard. `workspace` items sit in the sidebar body, `manage` items in its footer. */
export const DASHBOARD_NAV = [
  {
    label: 'Events',
    to: '/dashboard/events',
    icon: CalendarDays,
    group: 'workspace',
  },
  {
    label: 'Check-in',
    to: '/dashboard/check-in',
    icon: ScanLine,
    group: 'workspace',
  },
  {
    label: 'Settings',
    to: '/dashboard/settings',
    icon: Settings,
    group: 'manage',
  },
] as const
