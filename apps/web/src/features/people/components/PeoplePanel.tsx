import { FileX, SearchX, UsersRound } from 'lucide-react'
import { useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toPersonError } from '../api/mappers'
import { usePeople } from '../api/queries'
import type { PeopleFilters, PeopleOption } from '../types'
import { PeopleTable } from './PeopleTable'
import { PeopleToolbar } from './PeopleToolbar'
import type { PeopleFiltersChange } from './PeopleToolbar'
import { PersonDrawer } from './PersonDrawer'
import { PersonMismatches } from './PersonMismatches'

interface PeoplePanelProps {
  eventId: string
  /** The people of an archived event stay readable, but the API refuses every change (51002). */
  eventArchived: boolean
  /** The route owns the filters and the open person (they live in the URL); the panel only asks for a change. */
  filters: PeopleFilters
  onFiltersChange: (filters: PeopleFilters) => void
  /** The open event person (the drawer); the table opens one through a link. */
  openPersonId: string | undefined
  onClosePerson: () => void
  /** The page of the identity mismatches, in the URL too. */
  mismatchPage: number
  onMismatchPageChange: (page: number) => void
  /** The event's teams and the person types, read by the route from their own features. */
  teams: PeopleOption[] | undefined
  teamsFailed: boolean
  personTypes: PeopleOption[] | undefined
  personTypesFailed: boolean
  /** Shown in the drawer under the person's details (the stage history), composed by the route. */
  personExtra?: (person: {
    id: string
    sourceSubmissionId: string | null
  }) => ReactNode
}

// The People tab of an event (scope S5): everyone in it, with their type and team.
export function PeoplePanel({
  eventId,
  eventArchived,
  filters,
  onFiltersChange,
  openPersonId,
  onClosePerson,
  mismatchPage,
  onMismatchPageChange,
  teams,
  teamsFailed,
  personTypes,
  personTypesFailed,
  personExtra,
}: PeoplePanelProps) {
  const people = usePeople(eventId, filters)
  // Cosmetic: the API refuses every change without events.create.
  const editable = useCan('events.create') && !eventArchived
  const headingId = useId()
  // Where focus goes when the drawer closes and the person's row is not on screen.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const isFiltered = Boolean(
    filters.search || filters.teamId || filters.personTypeId,
  )
  const lists = { teams, teamsFailed, personTypes, personTypesFailed }

  // A new filter starts again from page 1: the current page may not exist in the new results.
  function changeFilters(change: PeopleFiltersChange) {
    onFiltersChange({ ...filters, ...change, page: 1 })
  }

  function clearFilters() {
    onFiltersChange({ page: 1, pageSize: filters.pageSize })
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby={headingId}>
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="sr-only outline-none"
      >
        People
      </h2>

      <PersonMismatches
        eventId={eventId}
        editable={editable}
        page={mismatchPage}
        onPageChange={onMismatchPageChange}
        afterChange={headingRef}
      />

      <PeopleToolbar
        filters={filters}
        teams={teams}
        teamsFailed={teamsFailed}
        personTypes={personTypes}
        personTypesFailed={personTypesFailed}
        onChange={changeFilters}
      />

      {/* A failed background refresh keeps the last data: the alert is for having no data at all. */}
      {people.data === undefined && !people.isError ? (
        <PeopleTableSkeleton />
      ) : people.data === undefined ? (
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The people could not be loaded"
            description={toPersonError(people.error).message}
          />
          <McButton
            variant="secondary"
            isLoading={people.isFetching}
            onClick={() => void people.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      ) : people.data.total === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={<SearchX />}
            title="Nobody matches these filters"
            description="Try another search, type or team, or clear the filters."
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
            icon={<UsersRound />}
            title="Nobody has joined this event yet"
            description="People appear here once they register or HR adds them."
          />
        )
      ) : people.data.data.length === 0 ? (
        // A page past the end, from an old link or after people left the results.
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
            people.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={people.isPlaceholderData}
        >
          <PeopleTable
            people={people.data.data}
            {...lists}
            openPersonId={openPersonId}
          />
          <Pager
            page={people.data.page}
            pageSize={people.data.pageSize}
            total={people.data.total}
            unit={{ one: 'person', other: 'people' }}
            onPageChange={(page) => onFiltersChange({ ...filters, page })}
          />
        </div>
      )}

      <PersonDrawer
        eventId={eventId}
        eventPersonId={openPersonId}
        onClose={onClosePerson}
        fallbackFocus={headingRef}
        editable={editable}
        personExtra={personExtra}
        {...lists}
      />
    </section>
  )
}

// About the size of a page of rows, so the table does not jump in when it loads.
function PeopleTableSkeleton() {
  return (
    <output aria-label="Loading the people" className="flex flex-col gap-2">
      {['a', 'b', 'c', 'd', 'e'].map((row) => (
        <McSkeleton key={row} rectangle height={44} className="w-full" />
      ))}
    </output>
  )
}
