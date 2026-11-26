import { Pencil, Trash2 } from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'
import type { DiscordLayout } from '../types'

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

interface DiscordLayoutRowProps {
  layout: DiscordLayout
  /** Shows Edit and Delete (events.create). */
  editable: boolean
  onEdit: () => void
  onDelete: () => void
}

// One layout template: its name and what it creates.
export function DiscordLayoutRow({
  layout,
  editable,
  onEdit,
  onDelete,
}: DiscordLayoutRowProps) {
  const { categories, roles } = layout.definition
  const channels = categories.reduce(
    (total, category) => total + category.channels.length,
    0,
  )
  return (
    <li className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5">
      <div className="flex min-h-11 min-w-0 flex-1 flex-col justify-center">
        <span className="paragraph-sm min-w-0 font-medium break-words text-foreground">
          {layout.name}
        </span>
        <span className="paragraph-xs text-muted-foreground">
          {[
            count(categories.length, 'category', 'categories'),
            count(channels, 'channel', 'channels'),
            count(roles.length, 'role', 'roles'),
          ].join(' · ')}
        </span>
      </div>
      {editable && (
        <div className="flex shrink-0">
          <McButton
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<Pencil aria-hidden="true" />}
            aria-label={`Edit ${layout.name}`}
            onClick={onEdit}
            className="min-h-11 min-w-11"
          />
          <McButton
            variant="tertiary"
            size="sm"
            icon="only"
            iconDefinition={<Trash2 aria-hidden="true" />}
            aria-label={`Delete ${layout.name}`}
            onClick={onDelete}
            className="min-h-11 min-w-11"
          />
        </div>
      )}
    </li>
  )
}
