import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  /** The next step, usually one McButton ("New event", "Clear filters"). */
  action?: ReactNode
}

// What every async list shows when it has nothing to show.
export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    // <output> is a live status region: a screen reader announces "no results" after a search.
    <output className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-12 text-center">
      {icon && (
        <div
          className="text-muted-foreground [&_svg]:size-8"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <p className="header-xs text-foreground">{title}</p>
        {description && (
          <p className="paragraph-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </output>
  )
}
