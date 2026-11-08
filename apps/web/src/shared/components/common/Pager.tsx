import { ChevronLeft, ChevronRight } from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'

interface PagerProps {
  page: number
  pageSize: number
  total: number
  /** What the list counts, in the singular and the plural (e.g. event, events). */
  unit: { one: string; other: string }
  onPageChange: (page: number) => void
  /** Names the landmark; two pagers on one screen need different names. */
  label?: string
}

// Previous / next for a server-paged list, with the page and the total count.
export function Pager({
  page,
  pageSize,
  total,
  unit,
  onPageChange,
  label = 'Pagination',
}: PagerProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="paragraph-sm text-muted-foreground" aria-live="polite">
        Page {page} of {pageCount} · {total}{' '}
        {total === 1 ? unit.one : unit.other}
      </p>
      <div className="flex gap-2">
        <McButton
          variant="secondary"
          size="sm"
          icon="leading"
          iconDefinition={<ChevronLeft aria-hidden="true" />}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="min-h-11"
        >
          Previous
        </McButton>
        <McButton
          variant="secondary"
          size="sm"
          icon="trailing"
          iconDefinition={<ChevronRight aria-hidden="true" />}
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          className="min-h-11"
        >
          Next
        </McButton>
      </div>
    </nav>
  )
}
