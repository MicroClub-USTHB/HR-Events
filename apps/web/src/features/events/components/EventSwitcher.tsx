import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { CalendarDays, Check, ChevronsUpDown } from 'lucide-react'
import { useOpenEvent } from '@/shared/hooks/use-open-event'
import { formatDateRange } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import {
  McDropdownMenu,
  McDropdownMenuContent,
  McDropdownMenuGroup,
  McDropdownMenuItem,
  McDropdownMenuLabel,
  McDropdownMenuSeparator,
  McDropdownMenuTrigger,
} from '@/shared/components/ui/mc-dropdown-menu'
import { eventDetailOptions, usePhases, useEvents } from '../api/queries'
import { phaseNameOf } from '../lib/phase-name'
import { EVENT_TABS } from '../types'
import type { EventTab } from '../types'

const isEventTab = (value: string | undefined): value is EventTab =>
  EVENT_TABS.some((tab) => tab === value)

// The open events a member can switch to: one page is plenty for a club.
const switchable = { page: 1, pageSize: 100, includeArchived: false }

/**
 * The event in focus, at the top of the sidebar. It carries the frame corners (the cadre signature) and opens a
 * list of the club's active events; picking one keeps the section the member is on.
 */
export function EventSwitcher() {
  const navigate = useNavigate()
  const { eventId, section } = useOpenEvent()
  const events = useEvents(switchable)
  const phases = usePhases()
  // An archived event is not in the active list: read it on its own.
  const listed = events.data?.data.find((event) => event.id === eventId)
  const detail = useQuery({
    ...eventDetailOptions(eventId ?? ''),
    enabled: Boolean(eventId) && events.isSuccess && !listed,
  })
  const current = listed ?? (eventId ? detail.data : undefined)

  function open(id: string) {
    if (section === 'checkin') {
      void navigate({ to: '/dashboard/check-in', search: { eventId: id } })
      return
    }
    void navigate({
      to: '/dashboard/events/$eventId',
      params: { eventId: id },
      search: { tab: isEventTab(section) ? section : 'overview' },
    })
  }

  return (
    <McDropdownMenu>
      <McDropdownMenuTrigger
        aria-label={
          current ? `Event: ${current.name}. Switch event` : 'Choose an event'
        }
        className={cn(
          'flex w-full items-center gap-2 rounded-xl border border-sidebar-border bg-card px-3 py-2.5 text-left text-card-foreground outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-sidebar-ring',
          current && 'frame-corners border-transparent',
        )}
      >
        <span className="grid min-w-0 flex-1 gap-0.5">
          {current ? (
            <>
              <span className="font-display truncate text-base leading-tight font-semibold">
                {current.name}
              </span>
              <span className="paragraph-xs truncate text-muted-foreground">
                {formatDateRange(current.startsAt, current.endsAt)} ·{' '}
                {phaseNameOf(current.phaseId, phases.data, phases.isError)}
              </span>
            </>
          ) : (
            <>
              <span className="font-display text-base leading-tight font-semibold">
                Choose an event
              </span>
              <span className="paragraph-xs text-muted-foreground">
                Its people and sections open here
              </span>
            </>
          )}
        </span>
        <ChevronsUpDown
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </McDropdownMenuTrigger>
      <McDropdownMenuContent align="start" className="w-64">
        <McDropdownMenuGroup>
          <McDropdownMenuLabel>Active events</McDropdownMenuLabel>
          {events.isError && (
            <p className="paragraph-xs px-2 py-1.5 text-destructive">
              The events could not be loaded.
            </p>
          )}
          {events.data?.data.length === 0 && (
            <p className="paragraph-xs px-2 py-1.5 text-muted-foreground">
              No active events.
            </p>
          )}
          {events.data?.data.map((event) => (
            <McDropdownMenuItem
              key={event.id}
              onClick={() => open(event.id)}
              className="h-auto min-h-9"
            >
              <span className="grid min-w-0 flex-1">
                <span className="truncate">{event.name}</span>
                <span className="paragraph-xs text-muted-foreground">
                  {formatDateRange(event.startsAt, event.endsAt)}
                </span>
              </span>
              {event.id === eventId && <Check aria-label="Open" />}
            </McDropdownMenuItem>
          ))}
        </McDropdownMenuGroup>
        <McDropdownMenuSeparator />
        <McDropdownMenuItem
          onClick={() => void navigate({ to: '/dashboard/events' })}
        >
          <CalendarDays aria-hidden="true" />
          All events
        </McDropdownMenuItem>
      </McDropdownMenuContent>
    </McDropdownMenu>
  )
}
