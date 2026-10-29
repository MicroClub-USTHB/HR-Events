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
      <McSkeleton rectangle height={32} width={160} />
      <McSkeleton rectangle height={44} className="w-full" />
      <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
        {Array.from({ length: ROWS }, (_, row) => (
          <McSkeleton key={row} rectangle height={20} className="w-full" />
        ))}
      </div>
    </div>
  )
}
