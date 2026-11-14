import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

export function PublicFormSkeleton() {
  return (
    <div
      className="flex flex-col gap-6 rounded-lg border border-border bg-card p-4 sm:p-6"
      aria-busy="true"
      aria-label="Loading the form"
    >
      <div className="flex flex-col gap-2">
        <McSkeleton rectangle height={28} className="w-2/3" />
        <McSkeleton rectangle height={16} className="w-full" />
      </div>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex flex-col gap-2">
          <McSkeleton rectangle height={14} className="w-1/3" />
          <McSkeleton rectangle height={44} className="w-full" />
        </div>
      ))}
      <McSkeleton rectangle height={44} className="w-full sm:w-40" />
    </div>
  )
}
