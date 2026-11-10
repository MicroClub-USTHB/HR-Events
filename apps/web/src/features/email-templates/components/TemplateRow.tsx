import { Eye, Pencil, Trash2 } from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'
import { KIND_LABELS, personTypeLabel, personTypePhrase } from '../lib/labels'
import type { EmailTemplate, PersonTypeOption } from '../types'

interface TemplateRowProps {
  template: EmailTemplate
  personTypes: readonly PersonTypeOption[] | undefined
  editable: boolean
  /** Opens the editor (or the read-only view). */
  onOpen: () => void
  /** Shown only when given and editable. */
  onRemove?: () => void
  /** The remove button's text, such as "Remove override". */
  removeLabel?: string
}

// One template: who it is for and its subject, with Edit (or View) and an optional remove.
export function TemplateRow({
  template,
  personTypes,
  editable,
  onOpen,
  onRemove,
  removeLabel = 'Remove',
}: TemplateRowProps) {
  const scope = personTypeLabel(template.personTypeId, personTypes)
  // Names the kind too: the same scope appears under each kind.
  const name = `the ${KIND_LABELS[template.kind].toLowerCase()} email for ${personTypePhrase(template.personTypeId, personTypes)}`
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="paragraph-sm font-medium text-foreground">
          {scope}
        </span>
        <span className="paragraph-sm truncate text-muted-foreground">
          <span className="sr-only">Subject: </span>
          {template.subject}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <McButton
          type="button"
          variant="secondary"
          size="sm"
          icon="leading"
          iconDefinition={
            editable ? (
              <Pencil aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )
          }
          aria-label={`${editable ? 'Edit' : 'View'} ${name}`}
          onClick={onOpen}
          className="min-h-11"
        >
          {editable ? 'Edit' : 'View'}
        </McButton>
        {editable && onRemove && (
          <McButton
            type="button"
            variant="tertiary"
            size="sm"
            icon="leading"
            iconDefinition={<Trash2 aria-hidden="true" />}
            aria-label={`${removeLabel}: ${name}`}
            onClick={onRemove}
            className="min-h-11"
          >
            {removeLabel}
          </McButton>
        )}
      </div>
    </li>
  )
}
