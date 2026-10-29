import { ChevronLeft, ChevronRight } from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'

interface EventsPagerProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export function EventsPager({
  page,
  pageSize,
  total,
  onPageChange,
}: EventsPagerProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="paragraph-sm text-muted-foreground" aria-live="polite">
        Page {page} of {pageCount} · {total} {total === 1 ? 'event' : 'events'}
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
