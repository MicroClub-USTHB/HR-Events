import { useId } from 'react'
import type { ReactNode } from 'react'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { KIND_DESCRIPTIONS, KIND_LABELS } from '../lib/labels'
import { TEMPLATE_KINDS } from '../types'
import type { TemplateKind } from '../types'

interface KindSectionProps {
  kind: TemplateKind
  onKindChange: (kind: TemplateKind) => void
  /** Shown beside the picker, such as an Add button. */
  action?: ReactNode
  children: ReactNode
}

const kindItems = TEMPLATE_KINDS.map((kind) => ({
  value: kind,
  label: KIND_LABELS[kind],
}))

const isKind = (value: unknown): value is TemplateKind =>
  TEMPLATE_KINDS.some((kind) => kind === value)

// The email kind on screen, picked from a list: what it is for, an optional action, then its templates.
// One kind at a time keeps the screen short; the region is named after the kind shown.
export function KindSection({
  kind,
  onKindChange,
  action,
  children,
}: KindSectionProps) {
  const labelId = useId()
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex w-full flex-col gap-1.5 sm:w-64">
          <span
            id={labelId}
            className="paragraph-sm font-medium text-muted-foreground"
          >
            Template
          </span>
          <McSelect
            items={kindItems}
            value={kind}
            onValueChange={(value) => {
              if (isKind(value)) {
                onKindChange(value)
              }
            }}
          >
            <McSelectTrigger
              aria-labelledby={labelId}
              className="min-h-11 w-full"
            >
              <McSelectValue />
            </McSelectTrigger>
            <McSelectContent>
              {kindItems.map((item) => (
                <McSelectItem key={item.value} value={item.value}>
                  {item.label}
                </McSelectItem>
              ))}
            </McSelectContent>
          </McSelect>
        </div>
        {action}
      </div>
      <h3 id={headingId} className="sr-only">
        {KIND_LABELS[kind]}
      </h3>
      <p className="paragraph-sm text-muted-foreground">
        {KIND_DESCRIPTIONS[kind]}
      </p>
      {children}
    </section>
  )
}
