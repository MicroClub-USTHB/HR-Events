import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { usePermissions } from '@/shared/hooks/use-can'
import { DASHBOARD_NAV } from '@/shared/lib/dashboard-nav'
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

/** Phones have no sidebar: the same items open in a drawer. */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const permissions = usePermissions()
  const visible = DASHBOARD_NAV.filter((item) => canOpen(item.to, permissions))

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
        {visible.map((item) => (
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
