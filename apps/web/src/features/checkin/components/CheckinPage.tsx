import { useId } from 'react'
import { CalendarSearch } from 'lucide-react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { PageHeader } from '@/shared/components/common/PageHeader'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import {
  McTabs,
  McTabsList,
  McTabsPanel,
  McTabsTrigger,
} from '@/shared/components/ui/mc-tabs'
import { useCan } from '@/shared/hooks/use-can'
import type {
  AttendanceFilters,
  CheckinEventOption,
  CheckinView,
} from '../types'
import { AttendancePanel } from './AttendancePanel'
import { ScanPanel } from './ScanPanel'

interface CheckinPageProps {
  /** The events that can be picked (the route passes the open, non-archived ones). */
  events: CheckinEventOption[]
  eventId: string | undefined
  view: CheckinView
  filters: AttendanceFilters
  onEventChange: (eventId: string) => void
  onViewChange: (view: CheckinView) => void
  onPageChange: (page: number) => void
}

// Scanning needs events.checkin; the attendance list opens with events.checkin or events.create.
// The server checks both again on every call.
export function CheckinPage({
  events,
  eventId,
  view,
  filters,
  onEventChange,
  onViewChange,
  onPageChange,
}: CheckinPageProps) {
  const canScan = useCan('events.checkin')
  const labelId = useId()
  const event = events.find((item) => item.id === eventId)
  // A member who cannot scan only has the attendance list.
  const activeView: CheckinView = canScan ? view : 'attendance'
  const items = events.map((item) => ({ value: item.id, label: item.name }))

  // Narrow for phones, but left-aligned like every other page so the heading does not jump.
  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageHeader
        eyebrow="Workspace"
        title="Check-in"
        description="Scan attendees' QR codes on event day and follow who has arrived."
      />

      <div className="flex flex-col gap-2">
        <span id={labelId} className="paragraph-md font-medium text-foreground">
          Event
        </span>
        <McSelect
          items={items}
          value={event?.id ?? null}
          onValueChange={(next) => {
            if (typeof next === 'string') {
              onEventChange(next)
            }
          }}
        >
          <McSelectTrigger
            aria-labelledby={labelId}
            className="min-h-12 w-full"
          >
            <McSelectValue placeholder="Pick an event" />
          </McSelectTrigger>
          <McSelectContent>
            {items.map((item) => (
              <McSelectItem key={item.value} value={item.value}>
                {item.label}
              </McSelectItem>
            ))}
          </McSelectContent>
        </McSelect>
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarSearch />}
          title="No events to check in"
          description="Check-in opens for an event once HR has created it."
        />
      ) : !event ? (
        <EmptyState
          icon={<CalendarSearch />}
          title="Pick an event to start"
          description="Scans are recorded for the selected event only."
        />
      ) : (
        <McTabs
          value={activeView}
          onValueChange={(next: CheckinView) => onViewChange(next)}
        >
          <McTabsList variant="line">
            {canScan && (
              <McTabsTrigger value="scan" className="min-h-11">
                Scan
              </McTabsTrigger>
            )}
            <McTabsTrigger value="attendance" className="min-h-11">
              Attendance
            </McTabsTrigger>
          </McTabsList>
          {canScan && (
            <McTabsPanel value="scan" className="pt-4">
              {/* A new event starts a clean scanner: nothing from the previous event carries over. */}
              <ScanPanel key={event.id} eventId={event.id} />
            </McTabsPanel>
          )}
          <McTabsPanel value="attendance" className="pt-4">
            <AttendancePanel
              eventId={event.id}
              filters={filters}
              onPageChange={onPageChange}
            />
          </McTabsPanel>
        </McTabs>
      )}
    </div>
  )
}
