import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

// Rows about the height of the real ones, so nothing jumps when the list arrives.
export function TemplateListSkeleton({ label }: { label: string }) {
  return (
    <output aria-busy="true" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: 3 }, (_, row) => (
        <McSkeleton key={row} rectangle height={64} className="w-full" />
      ))}
    </output>
  )
}
