import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

// Shaped like the detail page (back link, title, phase, tabs), so nothing jumps when the data arrives.
export function EventDetailSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading the event"
    >
      <McSkeleton rectangle height={20} className="w-full max-w-20" />
      <div className="flex flex-col gap-2">
        <McSkeleton rectangle height={32} className="w-full max-w-60" />
        <McSkeleton rectangle height={20} className="w-full max-w-xs" />
      </div>
      <McSkeleton rectangle height={44} className="w-full max-w-48" />
      <McSkeleton rectangle height={160} className="w-full" />
    </div>
  )
}
