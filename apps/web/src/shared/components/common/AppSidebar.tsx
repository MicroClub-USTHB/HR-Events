import { Link, useLocation } from '@tanstack/react-router'
import { CalendarCheck } from 'lucide-react'
import { usePermissions } from '@/shared/hooks/use-can'
import { DASHBOARD_NAV } from '@/shared/lib/dashboard-nav'
import { canOpen } from '@/shared/lib/route-access'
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

export function AppSidebar() {
  const { pathname } = useLocation()
  const permissions = usePermissions()
  // Links to areas the member cannot open are not rendered; the guard and the API refuse them anyway.
  const visible = DASHBOARD_NAV.filter((item) => canOpen(item.to, permissions))
  const workspace = visible.filter((item) => item.group === 'workspace')
  const manage = visible.filter((item) => item.group === 'manage')

  return (
    <McSidebar collapsible="icon">
      {/* h-14 and a bottom border, like the top bar, so the two rules form one line. */}
      <McSidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 py-0">
        <Link
          to="/dashboard"
          className="flex min-h-11 items-center gap-3 rounded-lg px-1 text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <CalendarCheck className="size-4" aria-hidden="true" />
          </span>
          <span className="grid min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="paragraph-sm truncate font-medium">HR Event</span>
            <span className="paragraph-xs truncate text-sidebar-foreground/70">
              Micro Club staff
            </span>
          </span>
        </Link>
      </McSidebarHeader>
      <McSidebarContent className="p-3">
        {workspace.length > 0 && (
          <McSidebarGroup className="p-0">
            <McSidebarGroupLabel>Workspace</McSidebarGroupLabel>
            <McSidebarGroupContent>
              <McSidebarMenu>
                {workspace.map((item) => (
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
        )}
      </McSidebarContent>
      {manage.length > 0 && (
        <>
          <McSidebarSeparator />
          <McSidebarFooter className="p-3">
            <McSidebarMenu>
              {manage.map((item) => (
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
        </>
      )}
      <McSidebarRail />
    </McSidebar>
  )
}
