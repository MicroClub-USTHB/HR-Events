import { CalendarDays, FileX, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toEventError } from '../api/mappers'
import { useEvents, usePhases } from '../api/queries'
import type { EventFilters, HrEvent } from '../types'
import { EventFormDialog } from './EventFormDialog'
import { EventsTableSkeleton } from './EventsListSkeleton'
import { EventsTable } from './EventsTable'
import { EventsToolbar } from './EventsToolbar'
import type { EventFiltersChange } from './EventsToolbar'

interface EventsListPageProps {
  filters: EventFilters
  /** The route owns the filters (they live in the URL); the page only asks for a change. */
  onFiltersChange: (filters: EventFilters) => void
  /** Called once a new event is saved; the route opens its detail page. */
  onEventCreated: (event: HrEvent) => void
}

export function EventsListPage({
  filters,
  onFiltersChange,
  onEventCreated,
}: EventsListPageProps) {
  const events = useEvents(filters)
  const phases = usePhases()
  // Cosmetic: the API still refuses a create without events.create.
  const canCreate = useCan('events.create')
  const [isCreating, setIsCreating] = useState(false)

  const newEventButton = (children: ReactNode) => (
    <McButton
      icon="leading"
      iconDefinition={<Plus aria-hidden="true" />}
      onClick={() => setIsCreating(true)}
      className="min-h-11 self-start"
    >
      {children}
    </McButton>
  )

  const isFiltered = Boolean(
    filters.search || filters.phaseId || filters.includeArchived,
  )

  // A new filter starts again from page 1: the current page may not exist in the new results.
  function changeFilters(change: EventFiltersChange) {
    onFiltersChange({ ...filters, ...change, page: 1 })
  }

  function clearFilters() {
    onFiltersChange({
      page: 1,
      pageSize: filters.pageSize,
      includeArchived: false,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="header-xs sm:header-sm text-foreground">Events</h1>
          <p className="paragraph-sm text-muted-foreground">
            Every club event, its dates and its current phase.
          </p>
        </div>
        {canCreate && newEventButton('New event')}
      </header>

      <EventFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        phases={phases.data}
        onSaved={(event) => {
          toast.success(`“${event.name}” created.`)
          onEventCreated(event)
        }}
      />

      <EventsToolbar
        filters={filters}
        phases={phases.data}
        onChange={changeFilters}
      />

      {phases.data === undefined && phases.isError && (
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The phases could not be loaded"
            description={toEventError(phases.error).message}
          />
          <McButton
            variant="secondary"
            onClick={() => void phases.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      )}

      {/* A failed background refresh keeps the last data: the alert is for having no data at all. */}
      {events.data === undefined && !events.isError ? (
        <EventsTableSkeleton />
      ) : events.data === undefined ? (
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The events could not be loaded"
            description={toEventError(events.error).message}
          />
          <McButton
            variant="secondary"
            onClick={() => void events.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      ) : events.data.total === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={<SearchX />}
            title="No events match these filters"
            description="Try another search or phase, or clear the filters."
            action={
              <McButton
                variant="secondary"
                onClick={clearFilters}
                className="min-h-11"
              >
                Clear filters
              </McButton>
            }
          />
        ) : (
          <EmptyState
            icon={<CalendarDays />}
            title="No events yet"
            description="Events created by HR appear here."
            action={canCreate ? newEventButton('New event') : undefined}
          />
        )
      ) : events.data.data.length === 0 ? (
        // A page past the end, from an old link or after events were archived.
        <EmptyState
          icon={<FileX />}
          title={`There is no page ${filters.page}`}
          description="These results fit on fewer pages."
          action={
            <McButton
              variant="secondary"
              onClick={() => onFiltersChange({ ...filters, page: 1 })}
              className="min-h-11"
            >
              Go to the first page
            </McButton>
          }
        />
      ) : (
        <div
          className={cn(
            'flex flex-col gap-4 transition-opacity',
            events.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={events.isPlaceholderData}
        >
          <EventsTable
            events={events.data.data}
            phases={phases.data}
            phasesFailed={phases.isError}
          />
          <Pager
            page={events.data.page}
            pageSize={events.data.pageSize}
            total={events.data.total}
            unit={{ one: 'event', other: 'events' }}
            onPageChange={(page) => onFiltersChange({ ...filters, page })}
          />
        </div>
      )}
    </div>
  )
}
