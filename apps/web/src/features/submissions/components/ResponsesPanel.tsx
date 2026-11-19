import { FileX, Inbox, RefreshCw, Rows3, SearchX } from 'lucide-react'
import { useRef } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McCard } from '@/shared/components/ui/mc-card'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { useCan } from '@/shared/hooks/use-can'
import { cn } from '@/shared/lib/utils'
import { toResponsesError } from '../api/mappers'
import { useSubmissions } from '../api/queries'
import type {
  SubmissionColumn,
  SubmissionFilters,
  SubmissionOption,
} from '../types'
import { ResponsesTable } from './ResponsesTable'
import { ResponsesToolbar } from './ResponsesToolbar'
import type { ResponsesFiltersChange } from './ResponsesToolbar'
import { SubmissionDrawer } from './SubmissionDrawer'

interface ResponsesPanelProps {
  formId: string
  formName: string
  /** The form's fields shown as columns; the drawer shows every answer. */
  fields: SubmissionColumn[]
  /** The event's teams and the workflows' stages; the route reads them from their own features. */
  teams: SubmissionOption[] | undefined
  teamsFailed: boolean
  stages: SubmissionOption[] | undefined
  stagesFailed: boolean
  /** The route owns the filters and the open submission (they live in the URL). */
  filters: SubmissionFilters
  onFiltersChange: (filters: SubmissionFilters) => void
  openSubmissionId: string | undefined
  onOpenSubmission: (submissionId: string | undefined) => void
  /** Whether the rows are shown under a team heading (a view option, kept in the URL). */
  groupByTeam: boolean
  onGroupByTeamChange: (grouped: boolean) => void
}

// The Responses tab of a form (scope S9): the answers HR reads, searched, filtered and paged by the API,
// with a drawer for one person's answers and history. Answers need events.responses.read; the API enforces it.
export function ResponsesPanel({
  formId,
  formName,
  fields,
  teams,
  teamsFailed,
  stages,
  stagesFailed,
  filters,
  onFiltersChange,
  openSubmissionId,
  onOpenSubmission,
  groupByTeam,
  onGroupByTeamChange,
}: ResponsesPanelProps) {
  const canRead = useCan('events.responses.read')
  const submissions = useSubmissions(formId, filters, canRead)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const isFiltered = Boolean(
    filters.search ||
    filters.current ||
    filters.linked !== undefined ||
    filters.stageId ||
    filters.teamId ||
    filters.dateFrom ||
    filters.dateTo,
  )

  // A new filter starts again from page 1: the current page may not exist in the new results.
  function changeFilters(change: ResponsesFiltersChange) {
    onFiltersChange({ ...filters, ...change, page: 1 })
  }

  function clearFilters() {
    onFiltersChange({ page: 1, pageSize: filters.pageSize })
  }

  if (!canRead) {
    return <ResponsesNoAccess />
  }

  return (
    <section className="flex flex-col gap-4" aria-label="Responses">
      <PageHeader
        eyebrow="Form"
        title="Responses"
        titleRef={headingRef}
        description={
          <>
            Answers submitted to <span className="font-medium">{formName}</span>
            .
          </>
        }
        actions={
          <>
            {teams !== undefined && teams.length > 0 && (
              <McButton
                type="button"
                variant={groupByTeam ? 'primary' : 'secondary'}
                aria-pressed={groupByTeam}
                icon="leading"
                iconDefinition={<Rows3 aria-hidden="true" />}
                onClick={() => onGroupByTeamChange(!groupByTeam)}
                className="min-h-11"
              >
                Group by team
              </McButton>
            )}
            <McButton
              variant="secondary"
              icon="leading"
              iconDefinition={<RefreshCw aria-hidden="true" />}
              isLoading={submissions.isFetching}
              onClick={() => void submissions.refetch()}
              className="min-h-11"
            >
              Refresh
            </McButton>
          </>
        }
      />

      <ResponsesToolbar
        filters={filters}
        teams={teams}
        teamsFailed={teamsFailed}
        stages={stages}
        stagesFailed={stagesFailed}
        onChange={changeFilters}
      />

      {/* A failed background refresh keeps the last data: the alert is for having no data at all. */}
      {submissions.data === undefined && !submissions.isError ? (
        <ResponsesTableSkeleton />
      ) : submissions.data === undefined ? (
        <div className="flex flex-col items-start gap-3">
          <McAlert
            variant="destructive"
            title="The responses could not be loaded"
            description={
              toResponsesError(
                submissions.error,
                'The responses could not be read.',
              ).message
            }
          />
          <McButton
            variant="secondary"
            isLoading={submissions.isFetching}
            onClick={() => void submissions.refetch()}
            className="min-h-11"
          >
            Retry
          </McButton>
        </div>
      ) : submissions.data.total === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={<SearchX />}
            title="No response matches these filters"
            description="Try another search, stage, team or date range, or clear the filters."
            action={
              <McButton
                variant="secondary"
                onClick={clearFilters}
                className="min-h-11"
              >
                Clear filters
              </McButton>
            }
          />
        ) : (
          <EmptyState
            icon={<Inbox />}
            title="No responses yet"
            description="Answers appear here once people submit this form."
          />
        )
      ) : submissions.data.data.length === 0 ? (
        // A page past the end, from an old link or after the results changed.
        <EmptyState
          icon={<FileX />}
          title={`There is no page ${filters.page}`}
          description="These results fit on fewer pages."
          action={
            <McButton
              variant="secondary"
              onClick={() => onFiltersChange({ ...filters, page: 1 })}
              className="min-h-11"
            >
              Go to the first page
            </McButton>
          }
        />
      ) : (
        <div
          className={cn(
            'flex flex-col gap-4 transition-opacity',
            submissions.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={submissions.isPlaceholderData}
        >
          <ResponsesTable
            submissions={submissions.data.data}
            fields={fields}
            groupByTeam={groupByTeam}
            onOpen={onOpenSubmission}
          />
          <Pager
            page={submissions.data.page}
            pageSize={submissions.data.pageSize}
            total={submissions.data.total}
            unit={{ one: 'response', other: 'responses' }}
            onPageChange={(page) => onFiltersChange({ ...filters, page })}
          />
        </div>
      )}

      <SubmissionDrawer
        formId={formId}
        submissionId={openSubmissionId}
        onClose={() => onOpenSubmission(undefined)}
        onOpen={onOpenSubmission}
        fallbackFocus={headingRef}
      />
    </section>
  )
}

// A member without events.responses.read may open the form (events.create), never its answers.
// Reaching this tab by URL, or losing the permission mid-session, shows this instead of the list.
export function ResponsesNoAccess() {
  return (
    <McCard className="gap-2 p-6">
      <McAlert
        variant="destructive"
        title="You cannot read this form’s responses"
        description="Reading answers needs the events.responses.read permission, which your roles do not give you. Ask an HR member or a club executive to grant it."
      />
    </McCard>
  )
}

// About the size of a page of rows, so the table does not jump in when it loads.
function ResponsesTableSkeleton() {
  return (
    <output
      aria-label="Loading the responses"
      aria-busy="true"
      className="flex flex-col gap-2"
    >
      {['a', 'b', 'c', 'd', 'e'].map((row) => (
        <McSkeleton key={row} rectangle height={44} className="w-full" />
      ))}
    </output>
  )
}
