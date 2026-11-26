import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import type { EventsView } from '../types'

const ROWS = 5
const CARDS = 6

interface EventsListSkeletonProps {
  /** The view the list will show. Grid by default. */
  view?: EventsView
}

// Shaped like the events page (title, toolbar, list), so nothing jumps when the data arrives.
export function EventsListSkeleton({ view = 'grid' }: EventsListSkeletonProps) {
  return (
    <div className="flex flex-col gap-6">
      <output className="sr-only">Loading events</output>
      <McSkeleton
        rectangle
        height={32}
        className="w-full max-w-40"
        aria-hidden="true"
      />
      <McSkeleton rectangle height={44} className="w-full" aria-hidden="true" />
      {/* The Grid / Table switch. */}
      <McSkeleton rectangle height={44} className="w-44" aria-hidden="true" />
      {view === 'grid' ? <GridCards /> : <TableRows />}
    </div>
  )
}

// The list part only: the events page already shows its title and toolbar while the list loads.
export function EventsResultsSkeleton({ view }: { view: EventsView }) {
  return (
    <div>
      <output className="sr-only">Loading events</output>
      {view === 'grid' ? <GridCards /> : <TableRows />}
    </div>
  )
}

function TableRows() {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      {Array.from({ length: ROWS }, (_, row) => (
        <McSkeleton
          key={row}
          rectangle
          height={20}
          className="w-full"
          aria-hidden="true"
        />
      ))}
    </div>
  )
}

// Same columns, card and line heights as EventsGrid: a header-xs title (32px) and paragraph-sm facts (20px).
function GridCards() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: CARDS }, (_, card) => (
        <McCard key={card} className="gap-3">
          <McSkeleton
            rectangle
            height={32}
            className="w-2/3"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-2">
            <McSkeleton
              rectangle
              height={20}
              className="w-1/2"
              aria-hidden="true"
            />
            <McSkeleton
              rectangle
              height={20}
              className="w-full"
              aria-hidden="true"
            />
            <McSkeleton
              rectangle
              height={20}
              className="w-1/3"
              aria-hidden="true"
            />
          </div>
        </McCard>
      ))}
    </div>
  )
}
