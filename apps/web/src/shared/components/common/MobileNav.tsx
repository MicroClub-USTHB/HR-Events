import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { usePermissions } from '@/shared/hooks/use-can'
import { useOpenEvent } from '@/shared/hooks/use-open-event'
import {
  DASHBOARD_NAV,
  EVENT_SECTIONS,
  canSeeSection,
  CHECKIN_SCREENS_VISIBLE,
} from '@/shared/lib/dashboard-nav'
import { canOpen } from '@/shared/lib/route-access'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDrawer,
  McDrawerContent,
  McDrawerHeader,
  McDrawerNavItem,
  McDrawerTitle,
  McDrawerTrigger,
} from '@/shared/components/ui/mc-drawer'

/** Phones have no sidebar: the same items (the open event's sections, then the club areas) open in a drawer. */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const permissions = usePermissions()
  const { eventId } = useOpenEvent()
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
      (CHECKIN_SCREENS_VISIBLE || item.to !== '/dashboard/check-in') &&
      !(eventId && item.to === '/dashboard/check-in'),
  )

  return (
    <McDrawer open={open} onOpenChange={setOpen}>
      <McDrawerTrigger asChild>
        <McButton
          variant="tertiary"
          icon="only"
          iconDefinition={<Menu aria-hidden="true" />}
          className="min-h-11 min-w-11 md:hidden"
        >
          Open menu
        </McButton>
      </McDrawerTrigger>
      <McDrawerContent>
        <McDrawerHeader>
          <McDrawerTitle>Menu</McDrawerTitle>
        </McDrawerHeader>
        {eventId &&
          sections.map((item) => (
            <McDrawerNavItem
              key={item.tab}
              icon={<item.icon aria-hidden="true" />}
              onClick={() => {
                setOpen(false)
                void (item.tab === 'checkin'
                  ? navigate({ to: '/dashboard/check-in', search: { eventId } })
                  : navigate({
                      to: '/dashboard/events/$eventId',
                      params: { eventId },
                      search: { tab: item.tab },
                    }))
              }}
            >
              {item.label}
            </McDrawerNavItem>
          ))}
        {club.map((item) => (
          <McDrawerNavItem
            key={item.to}
            icon={<item.icon aria-hidden="true" />}
            onClick={() => {
              setOpen(false)
              void navigate({ to: item.to })
            }}
          >
            {item.label}
          </McDrawerNavItem>
        ))}
      </McDrawerContent>
    </McDrawer>
  )
}
