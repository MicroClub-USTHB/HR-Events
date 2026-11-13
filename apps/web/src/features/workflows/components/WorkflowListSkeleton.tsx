import { McSkeleton } from '@/shared/components/ui/mc-skeleton'

// One card per workflow, about the height of a short workflow, so nothing jumps when the list arrives.
export function WorkflowListSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-4">
      <output className="sr-only">{label}</output>
      {Array.from({ length: 2 }, (_, card) => (
        <McSkeleton
          key={card}
          rectangle
          height={240}
          className="w-full"
          aria-hidden="true"
        />
      ))}
    </div>
  )
}
