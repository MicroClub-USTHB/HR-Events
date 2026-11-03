import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

const ROWS = 5

// Shaped like the events page (title, toolbar, table), so nothing jumps when the data arrives.
export function EventsListSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading events"
    >
      <McSkeleton rectangle height={32} className="w-full max-w-40" />
      <McSkeleton rectangle height={44} className="w-full" />
      <TableRows />
    </div>
  )
}

// The table part only: the events page already shows its title and toolbar while the list loads.
export function EventsTableSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading events">
      <TableRows />
    </div>
  )
}

function TableRows() {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      {Array.from({ length: ROWS }, (_, row) => (
        <McSkeleton key={row} rectangle height={20} className="w-full" />
      ))}
    </div>
  )
}
