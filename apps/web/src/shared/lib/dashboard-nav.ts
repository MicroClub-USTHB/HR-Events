import {
  CalendarDays,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  Mail,
  MessageSquare,
  ScanLine,
  Settings,
  UsersRound,
  Workflow,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { EventPermission } from '@hr-event/contracts'

/**
 * Club-wide areas of the dashboard, in the sidebar footer. Check-in is listed here only while no event is open:
 * inside an event it is one of the event's sections.
 */
export const DASHBOARD_NAV = [
  { label: 'All events', to: '/dashboard/events', icon: CalendarDays },
  { label: 'Check-in', to: '/dashboard/check-in', icon: ScanLine },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings },
] as const

// Reading people needs one of these (the same rule the event page applies to its People and Review screens).
const PEOPLE_READ: EventPermission[] = [
  'events.create',
  'events.review',
  'events.responses.read',
]

/**
 * The sections of one event, shown in the sidebar once an event is open. `tab` is the event page's `?tab=`
 * (the events feature's EVENT_TABS), except `checkin`, which opens the check-in page for that event.
 */
export const EVENT_SECTIONS = [
  { tab: 'overview', label: 'Overview', icon: LayoutGrid, group: 'event' },
  {
    tab: 'people',
    label: 'People',
    icon: UsersRound,
    group: 'event',
    permissions: PEOPLE_READ,
  },
  {
    tab: 'reviews',
    label: 'Review',
    icon: ClipboardCheck,
    group: 'event',
    permissions: PEOPLE_READ,
  },
  { tab: 'teams', label: 'Teams', icon: UsersRound, group: 'event' },
  { tab: 'checkin', label: 'Check-in', icon: ScanLine, group: 'event' },
  { tab: 'forms', label: 'Forms', icon: FileText, group: 'event' },
  {
    tab: 'emails',
    label: 'Emails',
    icon: Mail,
    group: 'event',
    permissions: ['events.create', 'events.email.send'],
  },
  { tab: 'workflows', label: 'Workflows', icon: Workflow, group: 'setup' },
  { tab: 'discord', label: 'Discord', icon: MessageSquare, group: 'setup' },
] as const satisfies ReadonlyArray<{
  tab: string
  label: string
  icon: LucideIcon
  group: 'event' | 'setup'
  permissions?: EventPermission[]
}>

export type EventSection = (typeof EVENT_SECTIONS)[number]

/** Whether a member sees an event section in the sidebar (the server still decides every action). */
export function canSeeSection(
  section: EventSection,
  permissions: readonly EventPermission[],
): boolean {
  if (section.tab === 'checkin') {
    return (['events.checkin', 'events.create'] as const).some((p) =>
      permissions.includes(p),
    )
  }
  if (!('permissions' in section)) {
    return true
  }
  return section.permissions.some((p) => permissions.includes(p))
}

/** The label of an event section, for the breadcrumb. */
export function sectionLabel(tab: string | undefined): string | undefined {
  return EVENT_SECTIONS.find((section) => section.tab === tab)?.label
}
