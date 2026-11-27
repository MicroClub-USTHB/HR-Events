import { useState } from 'react'
import type { ReactNode } from 'react'
import { Settings } from 'lucide-react'
import { Link, useLocation, useSearch } from '@tanstack/react-router'
import { usePermissions } from '@/shared/hooks/use-can'
import { useOpenEvent } from '@/shared/hooks/use-open-event'
import {
  DASHBOARD_NAV,
  EVENT_SECTIONS,
  SETTINGS_SECTIONS,
  canSeeSection,
  canSeeSetting,
  CHECKIN_SCREENS_VISIBLE,
  EVENT_SECTION_GROUPS,
} from '@/shared/lib/dashboard-nav'
import { useSidebarGroupsStore } from '@/shared/stores/sidebar-groups-store'
import { canOpen } from '@/shared/lib/route-access'
import { BrandMark } from './BrandMark'
import {
  McSidebar,
  McSidebarCollapsible,
  McSidebarContent,
  McSidebarFooter,
  McSidebarHeader,
  McSidebarMenu,
  McSidebarMenuButton,
  McSidebarMenuItem,
  McSidebarMenuSubButton,
  McSidebarMenuSubItem,
  McSidebarRail,
} from '@/shared/components/ui/mc-sidebar'

interface AppSidebarProps {
  /** The event picker, supplied by the route (the events feature), so shared/ never imports a feature. */
  eventSwitcher?: ReactNode
}

/**
 * The MC-HR workspace sidebar: the event in focus and its sections, then the club-wide areas.
 * Every link is a real URL (the event page's `?tab=`), so a section can be shared and survives a refresh.
 */
export function AppSidebar({ eventSwitcher }: AppSidebarProps) {
  const { pathname } = useLocation()
  const permissions = usePermissions()
  // A group is open until the member closes it, and keeps that choice across pages and across a rebuild of the
  // sidebar. Settings alone starts closed, and opens when its own pages are on screen.
  const openById = useSidebarGroupsStore((state) => state.openById)
  const setGroupOpen = useSidebarGroupsStore((state) => state.setOpen)
  const { eventId: openEventId, section } = useOpenEvent()
  const settingsSearch = useSearch({ strict: false }) as { section?: string }
  const onSettings = pathname.startsWith('/dashboard/settings')
  // Settings is club-wide, so its URL names no event: keep showing the event the member came from, until they
  // go to another page that has none (the events list, the dashboard).
  const [lastEventId, setLastEventId] = useState<string>()
  // Updated while rendering (React re-renders at once), so no frame shows the groups missing.
  if (openEventId && openEventId !== lastEventId) {
    setLastEventId(openEventId)
  } else if (!openEventId && !onSettings && lastEventId !== undefined) {
    setLastEventId(undefined)
  }
  const eventId = openEventId ?? (onSettings ? lastEventId : undefined)
  const settingsPages = SETTINGS_SECTIONS.filter((item) =>
    canSeeSetting(item, permissions),
  )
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
      item.to !== '/dashboard/settings' &&
      (CHECKIN_SCREENS_VISIBLE || item.to !== '/dashboard/check-in') &&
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
            <BrandMark className="size-7" />
          </span>
          <span className="font-display text-lg leading-none font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">
            MC-HR
          </span>
        </Link>
      </McSidebarHeader>

      <McSidebarContent className="gap-4 p-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:px-1.5">
        {eventSwitcher && (
          <div className="group-data-[collapsible=icon]:hidden">
            {eventSwitcher}
          </div>
        )}
        {/* The groups are drop-downs, stacked one under the other; each stays as the member left it.
            The event's own group holds only Overview now, so that one link stands on its own, above the groups. */}
        <McSidebarMenu>
          {eventId &&
            EVENT_SECTION_GROUPS.map((group) => {
              const items = sections.filter((item) => item.group === group.id)
              if (items.length === 0) {
                return null
              }
              const link = (item: (typeof items)[number]) =>
                item.tab === 'checkin' ? (
                  <Link to="/dashboard/check-in" search={{ eventId }} />
                ) : (
                  <Link
                    to="/dashboard/events/$eventId"
                    params={{ eventId }}
                    search={{ tab: item.tab }}
                  />
                )
              if (group.id === 'event') {
                return items.map((item) => (
                  <McSidebarMenuItem key={item.tab}>
                    <McSidebarMenuButton
                      tooltip={item.label}
                      isActive={section === item.tab}
                      render={link(item)}
                    >
                      <item.icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </McSidebarMenuButton>
                  </McSidebarMenuItem>
                ))
              }
              return (
                <McSidebarCollapsible
                  key={group.id}
                  label={group.label}
                  icon={group.icon}
                  tooltip={group.label}
                  open={openById[group.id] ?? true}
                  onOpenChange={(open) => setGroupOpen(group.id, open)}
                >
                  {items.map((item) => (
                    <McSidebarMenuSubItem key={item.tab}>
                      <McSidebarMenuSubButton
                        isActive={section === item.tab}
                        render={link(item)}
                      >
                        <item.icon aria-hidden="true" />
                        <span>{item.label}</span>
                      </McSidebarMenuSubButton>
                    </McSidebarMenuSubItem>
                  ))}
                </McSidebarCollapsible>
              )
            })}
          {canOpen('/dashboard/settings', permissions) && (
            <McSidebarCollapsible
              label="Settings"
              icon={Settings}
              tooltip="Settings"
              open={openById.settings ?? onSettings}
              onOpenChange={(open) => setGroupOpen('settings', open)}
            >
              {settingsPages.map((page) => (
                <McSidebarMenuSubItem key={page.id}>
                  <McSidebarMenuSubButton
                    isActive={
                      onSettings &&
                      (settingsSearch.section ?? 'workflows') === page.id
                    }
                    render={
                      <Link
                        to="/dashboard/settings"
                        search={{ section: page.id }}
                      />
                    }
                  >
                    <span>{page.label}</span>
                  </McSidebarMenuSubButton>
                </McSidebarMenuSubItem>
              ))}
            </McSidebarCollapsible>
          )}
        </McSidebarMenu>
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
