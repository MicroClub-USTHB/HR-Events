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
 * Whether the check-in screens are shown: the sidebar and mobile entries, the page itself and the QR code in a
 * person's details. They are hidden for now (owner request, 27 Nov 2026); the API and the stored codes are untouched,
 * so turning this on brings everything back.
 */
export const CHECKIN_SCREENS_VISIBLE = false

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

/** The club-wide settings pages, shown under "Settings" in the sidebar. `section` is the settings page's `?section=`. */
export const SETTINGS_SECTIONS = [
  { id: 'workflows', label: 'Default workflows' },
  { id: 'types', label: 'Person types' },
  {
    id: 'emails',
    label: 'Email templates',
    permissions: ['events.create', 'events.email.send'],
  },
  { id: 'discord', label: 'Discord layouts' },
] as const satisfies ReadonlyArray<{
  id: string
  label: string
  permissions?: EventPermission[]
}>

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id']

/** Whether a member sees a settings page (the server still decides every action). */
export function canSeeSetting(
  item: (typeof SETTINGS_SECTIONS)[number],
  permissions: readonly EventPermission[],
): boolean {
  if (!('permissions' in item)) {
    return true
  }
  return item.permissions.some((p) => permissions.includes(p))
}

export type EventSectionGroup =
  'event' | 'registration' | 'people' | 'communication'

/** The sidebar groups of an event, in order: the event itself, how people register, who they are, how we reach them. */
export const EVENT_SECTION_GROUPS: ReadonlyArray<{
  id: EventSectionGroup
  label: string
  icon: LucideIcon
}> = [
  { id: 'event', label: 'This event', icon: CalendarDays },
  { id: 'registration', label: 'Registration', icon: FileText },
  { id: 'people', label: 'People', icon: UsersRound },
  { id: 'communication', label: 'Communication', icon: Mail },
]

/**
 * The sections of one event, shown in the sidebar once an event is open. `tab` is the event page's `?tab=`
 * (the events feature's EVENT_TABS), except `checkin`, which opens the check-in page for that event.
 */
export const EVENT_SECTIONS = [
  { tab: 'overview', label: 'Overview', icon: LayoutGrid, group: 'event' },
  { tab: 'checkin', label: 'Check-in', icon: ScanLine, group: 'event' },
  { tab: 'forms', label: 'Forms', icon: FileText, group: 'registration' },
  {
    tab: 'workflows',
    label: 'Workflows',
    icon: Workflow,
    group: 'registration',
  },
  {
    tab: 'people',
    label: 'People',
    icon: UsersRound,
    group: 'people',
    permissions: PEOPLE_READ,
  },
  {
    tab: 'reviews',
    label: 'Review',
    icon: ClipboardCheck,
    group: 'people',
    permissions: PEOPLE_READ,
  },
  { tab: 'teams', label: 'Teams', icon: UsersRound, group: 'people' },
  {
    tab: 'emails',
    label: 'Emails',
    icon: Mail,
    group: 'communication',
    permissions: ['events.create', 'events.email.send'],
  },
  {
    tab: 'discord',
    label: 'Discord',
    icon: MessageSquare,
    group: 'communication',
  },
] as const satisfies ReadonlyArray<{
  tab: string
  label: string
  icon: LucideIcon
  group: EventSectionGroup
  permissions?: EventPermission[]
}>

export type EventSection = (typeof EVENT_SECTIONS)[number]

/** Whether a member sees an event section in the sidebar (the server still decides every action). */
export function canSeeSection(
  section: EventSection,
  permissions: readonly EventPermission[],
): boolean {
  if (section.tab === 'checkin') {
    return (
      CHECKIN_SCREENS_VISIBLE &&
      (['events.checkin', 'events.create'] as const).some((p) =>
        permissions.includes(p),
      )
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
