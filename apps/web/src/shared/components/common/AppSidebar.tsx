import type { ReactNode } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { usePermissions } from '@/shared/hooks/use-can'
import { useOpenEvent } from '@/shared/hooks/use-open-event'
import {
  DASHBOARD_NAV,
  EVENT_SECTIONS,
  canSeeSection,
} from '@/shared/lib/dashboard-nav'
import type { EventSection } from '@/shared/lib/dashboard-nav'
import { canOpen } from '@/shared/lib/route-access'
import { CadreMark } from './CadreMark'
import {
  McSidebar,
  McSidebarContent,
  McSidebarFooter,
  McSidebarGroup,
  McSidebarGroupContent,
  McSidebarGroupLabel,
  McSidebarHeader,
  McSidebarMenu,
  McSidebarMenuButton,
  McSidebarMenuItem,
  McSidebarRail,
} from '@/shared/components/ui/mc-sidebar'

interface AppSidebarProps {
  /** The event picker, supplied by the route (the events feature), so shared/ never imports a feature. */
  eventSwitcher?: ReactNode
}

/**
 * The cadre workspace sidebar: the event in focus and its sections, then the club-wide areas.
 * Every link is a real URL (the event page's `?tab=`), so a section can be shared and survives a refresh.
 */
export function AppSidebar({ eventSwitcher }: AppSidebarProps) {
  const { pathname } = useLocation()
  const permissions = usePermissions()
  const { eventId, section } = useOpenEvent()
  const canOpenEvents = canOpen('/dashboard/events', permissions)

  const sections = eventId
    ? EVENT_SECTIONS.filter(
        (item) =>
          canSeeSection(item, permissions) &&
          (item.tab === 'checkin' || canOpenEvents),
      )
    : []
  const club = DASHBOARD_NAV.filter(
    (item) =>
      canOpen(item.to, permissions) &&
      // Inside an event, check-in is one of its sections.
      !(eventId && item.to === '/dashboard/check-in'),
  )

  return (
    <McSidebar collapsible="icon">
      {/* h-14 and a bottom border, like the top bar, so the two rules form one line. */}
      <McSidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 py-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-1.5">
        <Link
          to="/dashboard"
          className="flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-sidebar-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span className="flex size-8 shrink-0 items-center justify-center text-sidebar-primary">
            <CadreMark className="size-7" />
          </span>
          <span className="font-display text-lg leading-none font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">
            cadre
          </span>
        </Link>
      </McSidebarHeader>

      <McSidebarContent className="gap-4 p-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:px-1.5">
        {eventSwitcher && (
          <div className="group-data-[collapsible=icon]:hidden">
            {eventSwitcher}
          </div>
        )}
        {eventId && (
          <>
            <SectionGroup
              label="This event"
              items={sections.filter((item) => item.group === 'event')}
              eventId={eventId}
              current={section}
            />
            <SectionGroup
              label="Setup"
              items={sections.filter((item) => item.group === 'setup')}
              eventId={eventId}
              current={section}
            />
          </>
        )}
      </McSidebarContent>

      {club.length > 0 && (
        <McSidebarFooter className="border-t border-sidebar-border p-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-1.5">
          <McSidebarMenu>
            {club.map((item) => (
              <McSidebarMenuItem key={item.to}>
                <McSidebarMenuButton
                  tooltip={item.label}
                  // "All events" stays quiet while one event is open: that event's section is the selection.
                  isActive={
                    item.to === '/dashboard/events'
                      ? !eventId && pathname.startsWith(item.to)
                      : pathname.startsWith(item.to)
                  }
                  render={<Link to={item.to} />}
                >
                  <item.icon aria-hidden="true" />
                  <span>{item.label}</span>
                </McSidebarMenuButton>
              </McSidebarMenuItem>
            ))}
          </McSidebarMenu>
        </McSidebarFooter>
      )}
      <McSidebarRail />
    </McSidebar>
  )
}

function SectionGroup({
  label,
  items,
  eventId,
  current,
}: {
  label: string
  items: EventSection[]
  eventId: string
  current: string | undefined
}) {
  if (items.length === 0) {
    return null
  }
  return (
    <McSidebarGroup className="p-0">
      <McSidebarGroupLabel>{label}</McSidebarGroupLabel>
      <McSidebarGroupContent>
        <McSidebarMenu>
          {items.map((item) => (
            <McSidebarMenuItem key={item.tab}>
              <McSidebarMenuButton
                tooltip={item.label}
                isActive={current === item.tab}
                render={
                  item.tab === 'checkin' ? (
                    <Link to="/dashboard/check-in" search={{ eventId }} />
                  ) : (
                    <Link
                      to="/dashboard/events/$eventId"
                      params={{ eventId }}
                      search={{ tab: item.tab }}
                    />
                  )
                }
              >
                <item.icon aria-hidden="true" />
                <span>{item.label}</span>
              </McSidebarMenuButton>
            </McSidebarMenuItem>
          ))}
        </McSidebarMenu>
      </McSidebarGroupContent>
    </McSidebarGroup>
  )
}
