import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

/** Placeholder with the dashboard's shape while the signed-in member is loaded. */
export function DashboardSkeleton() {
  return (
    <div className="flex min-h-svh bg-background">
      <output className="sr-only">Loading the dashboard</output>
      <div
        aria-hidden="true"
        className="hidden w-64 shrink-0 flex-col gap-3 border-r border-border p-3 md:flex"
      >
        <McSkeleton rectangle height={44} />
        <McSkeleton rectangle height={36} />
        <McSkeleton rectangle height={36} />
      </div>
      <div aria-hidden="true" className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-end gap-2 border-b border-border px-4">
          <McSkeleton width={44} height={44} />
        </div>
        <div className="flex flex-col gap-3 p-4 sm:p-6">
          <McSkeleton rectangle height={32} width="40%" />
          <McSkeleton rectangle height={160} />
        </div>
      </div>
    </div>
  )
}
