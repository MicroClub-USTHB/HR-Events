import { ChevronRight } from 'lucide-react'
import {
  McCollapsible,
  McCollapsibleContent,
  McCollapsibleTrigger,
} from '@/shared/components/ui/mc-collapsible'
import type { PersonType } from '../types'

// Archived types, closed by default and read-only: nothing un-archives a type yet. They stay in the
// list because people already linked to them keep their type.
export function ArchivedPersonTypes({ types }: { types: PersonType[] }) {
  return (
    <McCollapsible className="flex flex-col gap-2">
      <McCollapsibleTrigger className="paragraph-sm flex min-h-11 items-center gap-2 self-start rounded-md px-2 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&[data-panel-open]>svg]:rotate-90">
        <ChevronRight
          className="size-4 transition-transform motion-reduce:transition-none"
          aria-hidden="true"
        />
        Archived ({types.length})
      </McCollapsibleTrigger>
      <McCollapsibleContent>
        <ul className="flex flex-col gap-1 rounded-lg border border-border p-3">
          {types.map((type) => (
            <li
              key={type.id}
              className="paragraph-sm break-words text-muted-foreground"
            >
              {type.name}
            </li>
          ))}
        </ul>
      </McCollapsibleContent>
    </McCollapsible>
  )
}
