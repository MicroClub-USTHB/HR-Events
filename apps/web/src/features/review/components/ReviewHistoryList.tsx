import {
  DataTable,
  createDataTableColumns,
} from '@/shared/components/common/DataTable'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toReviewError } from '../api/mappers'
import { useReviewHistory } from '../api/queries'
import type {
  DecisionOutcome,
  ReviewDecision,
  ReviewHistoryFilters,
} from '../types'

interface ReviewHistoryListProps {
  eventId: string
  filters: ReviewHistoryFilters
  onFiltersChange: (filters: ReviewHistoryFilters) => void
}

const column = createDataTableColumns<ReviewDecision>()

const columns = column.columns([
  column.accessor('decidedAt', {
    header: 'Date & Time',
    cell: (info) => (
      <span className="whitespace-nowrap text-muted-foreground">
        {formatDate(info.getValue())}
      </span>
    ),
  }),
  column.accessor('outcome', {
    header: 'Outcome',
    cell: (info) => <OutcomeBadge outcome={info.getValue()} />,
  }),
  column.accessor('eventPersonId', {
    header: 'Person ID',
    cell: (info) => (
      <span
        className="paragraph-xs font-mono text-muted-foreground"
        title={info.getValue()}
      >
        {info.getValue().slice(0, 8)}…
      </span>
    ),
  }),
  column.accessor('reason', {
    header: 'Reason',
    cell: (info) => {
      const reason = info.getValue()
      return reason ? (
        <span className="break-words text-foreground">{reason}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      )
    },
  }),
  column.accessor('source', {
    header: 'Source',
    cell: (info) => (
      <span className="paragraph-xs font-medium text-muted-foreground">
        {info.getValue() === 'direct_add' ? 'Direct Add' : 'Review'}
      </span>
    ),
  }),
  column.accessor('decidedBy', {
    header: 'Decided by',
    cell: (info) => (
      <span className="paragraph-xs font-mono text-muted-foreground">
        {info.getValue()}
      </span>
    ),
  }),
])

export function ReviewHistoryList({
  eventId,
  filters,
  onFiltersChange,
}: ReviewHistoryListProps) {
  const historyQuery = useReviewHistory(eventId, filters)

  if (historyQuery.isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <McSkeleton rectangle height={44} className="w-full" />
        <McSkeleton rectangle height={44} className="w-full" />
        <McSkeleton rectangle height={44} className="w-full" />
      </div>
    )
  }

  if (historyQuery.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="Review history could not be loaded"
          description={toReviewError(historyQuery.error).message}
        />
        <McButton
          variant="secondary"
          onClick={() => void historyQuery.refetch()}
          className="min-h-11"
        >
          Retry
        </McButton>
      </div>
    )
  }

  const { data: decisions = [], total = 0 } = historyQuery.data ?? {}

  if (decisions.length === 0) {
    return (
      <EmptyState
        title="No decisions recorded yet"
        description="Every review decision and direct admission will appear here in chronological order."
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        columns={columns}
        data={decisions}
        getRowId={(row) => row.id}
      />

      <Pager
        page={filters.page}
        pageSize={filters.pageSize}
        total={total}
        unit={{ one: 'decision', other: 'decisions' }}
        onPageChange={(nextPage) =>
          onFiltersChange({ ...filters, page: nextPage })
        }
        label="Review history pagination"
      />
    </div>
  )
}

function OutcomeBadge({ outcome }: { outcome: DecisionOutcome }) {
  if (outcome === 'accepted') {
    return <McBadge variant="primary">Accepted</McBadge>
  }
  if (outcome === 'waitlisted') {
    return <McBadge variant="secondary">Waitlisted</McBadge>
  }
  return <McBadge variant="destructive">Rejected</McBadge>
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
