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
import { useCan } from '@/shared/hooks/use-can'
import type { AttendanceFilters, CheckinEventOption } from '../types'
import { AttendancePanel } from './AttendancePanel'
import { ScanPanel } from './ScanPanel'

interface CheckinPageProps {
  /** The events that can be picked (the route passes the open, non-archived ones). */
  events: CheckinEventOption[]
  eventId: string | undefined
  filters: AttendanceFilters
  onEventChange: (eventId: string) => void
  onPageChange: (page: number) => void
}

// Scanning needs events.checkin; the attendance list opens with events.checkin or events.create.
// The server checks both again on every call.
// Layout: the scanner and the arrivals side by side on a wide screen, the scanner first on a phone.
export function CheckinPage({
  events,
  eventId,
  filters,
  onEventChange,
  onPageChange,
}: CheckinPageProps) {
  const canScan = useCan('events.checkin')
  const labelId = useId()
  const event = events.find((item) => item.id === eventId)
  const items = events.map((item) => ({ value: item.id, label: item.name }))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Check-in"
        description={
          event
            ? `${event.name} · scan the QR code from each person's acceptance email`
            : "Scan the QR code from each person's acceptance email"
        }
        actions={
          events.length > 0 && (
            <div className="flex w-full flex-col gap-1.5 sm:w-64">
              <span
                id={labelId}
                className="paragraph-xs font-medium text-muted-foreground"
              >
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
                  className="min-h-11 w-full"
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
          )
        }
      />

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
        <div
          className={
            canScan
              ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]'
              : 'flex flex-col gap-6'
          }
        >
          {canScan && (
            // A new event starts a clean scanner: nothing from the previous event carries over.
            <ScanPanel key={event.id} eventId={event.id} />
          )}
          <AttendancePanel
            eventId={event.id}
            filters={filters}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  )
}
