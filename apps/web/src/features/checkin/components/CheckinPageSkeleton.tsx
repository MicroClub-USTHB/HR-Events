import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

// The page while the events load: header, event picker and the scan area, at their final sizes.
export function CheckinPageSkeleton() {
  return (
    <output
      aria-label="Loading check-in"
      className="mx-auto flex w-full max-w-3xl flex-col gap-5"
    >
      <McSkeleton rectangle height={64} className="w-full" />
      <McSkeleton rectangle height={48} className="w-full" />
      <McSkeleton rectangle height={320} className="w-full" />
    </output>
  )
}
