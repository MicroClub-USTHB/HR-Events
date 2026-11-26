import type { ReactNode, Ref } from 'react'

interface PageHeaderProps {
  /** Small uppercase label above the title: the area the page belongs to ("Workspace", "Event"). */
  eyebrow?: string
  title: ReactNode
  /** Beside the title, such as a status badge. */
  titleAddon?: ReactNode
  description?: ReactNode
  /** The page's main actions, right of the title on wide screens. */
  actions?: ReactNode
  /** For pages that move focus to their heading (after a save, an archive). */
  titleRef?: Ref<HTMLHeadingElement>
}

// The one page heading every dashboard page uses: a dense row, an uppercase area label, then the title.
export function PageHeader({
  eyebrow,
  title,
  titleAddon,
  description,
  actions,
  titleRef,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && (
          <p className="paragraph-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {eyebrow}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h1
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            className="header-xs sm:header-sm min-w-0 break-words text-foreground outline-none"
          >
            {title}
          </h1>
          {titleAddon}
        </div>
        {description && (
          <p className="paragraph-sm break-words text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
