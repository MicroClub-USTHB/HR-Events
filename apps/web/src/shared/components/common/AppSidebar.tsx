import { Link, useLocation } from '@tanstack/react-router'
import { CalendarCheck } from 'lucide-react'
import { DASHBOARD_NAV } from '@/shared/lib/dashboard-nav'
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
  McSidebarSeparator,
} from '@/shared/components/ui/mc-sidebar'

const WORKSPACE = DASHBOARD_NAV.filter((item) => item.group === 'workspace')
const MANAGE = DASHBOARD_NAV.filter((item) => item.group === 'manage')

export function AppSidebar() {
  const { pathname } = useLocation()

  return (
    <McSidebar collapsible="icon">
      <McSidebarHeader className="p-3">
        <Link
          to="/dashboard/events"
          className="flex min-h-11 items-center gap-3 rounded-lg px-1 text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <CalendarCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="grid min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="header-xs truncate font-semibold">HR Event</span>
            <span className="paragraph-xs truncate text-sidebar-foreground/70">
              Micro Club staff
            </span>
          </span>
        </Link>
      </McSidebarHeader>
      <McSidebarSeparator />
      <McSidebarContent className="p-3">
        <McSidebarGroup className="p-0">
          <McSidebarGroupLabel>Workspace</McSidebarGroupLabel>
          <McSidebarGroupContent>
            <McSidebarMenu>
              {WORKSPACE.map((item) => (
                <McSidebarMenuItem key={item.to}>
                  <McSidebarMenuButton
                    tooltip={item.label}
                    isActive={pathname.startsWith(item.to)}
                    render={<Link to={item.to} />}
                  >
                    <item.icon aria-hidden="true" />
                    <span>{item.label}</span>
                  </McSidebarMenuButton>
                </McSidebarMenuItem>
              ))}
            </McSidebarMenu>
          </McSidebarGroupContent>
        </McSidebarGroup>
      </McSidebarContent>
      <McSidebarSeparator />
      <McSidebarFooter className="p-3">
        <McSidebarMenu>
          {MANAGE.map((item) => (
            <McSidebarMenuItem key={item.to}>
              <McSidebarMenuButton
                tooltip={item.label}
                isActive={pathname.startsWith(item.to)}
                render={<Link to={item.to} />}
              >
                <item.icon aria-hidden="true" />
                <span>{item.label}</span>
              </McSidebarMenuButton>
            </McSidebarMenuItem>
          ))}
        </McSidebarMenu>
      </McSidebarFooter>
      <McSidebarRail />
    </McSidebar>
  )
}
