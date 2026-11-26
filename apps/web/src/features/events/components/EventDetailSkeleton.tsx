import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

// Shaped like the detail page (back link, title, phase, tabs), so nothing jumps when the data arrives.
export function EventDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <output className="sr-only">Loading the event</output>
      <McSkeleton
        rectangle
        height={20}
        className="w-full max-w-20"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-2">
        <McSkeleton
          rectangle
          height={32}
          className="w-full max-w-60"
          aria-hidden="true"
        />
        <McSkeleton
          rectangle
          height={20}
          className="w-full max-w-xs"
          aria-hidden="true"
        />
      </div>
      <McSkeleton
        rectangle
        height={44}
        className="w-full max-w-48"
        aria-hidden="true"
      />
      <McSkeleton
        rectangle
        height={160}
        className="w-full"
        aria-hidden="true"
      />
    </div>
  )
}
