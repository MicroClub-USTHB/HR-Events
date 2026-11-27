import { useState, useId, useMemo } from 'react'
import { Plus, Search, UserCheck, X } from 'lucide-react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McBadge } from '@/shared/components/ui/mc-badge'
import { McButton } from '@/shared/components/ui/mc-button'
import {
  McDialog,
  McDialogContent,
  McDialogHeader,
  McDialogTitle,
} from '@/shared/components/ui/mc-dialog'
import { McInput } from '@/shared/components/ui/mc-input'
import {
  McSelect,
  McSelectContent,
  McSelectItem,
  McSelectTrigger,
  McSelectValue,
} from '@/shared/components/ui/mc-select'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import {
  McTabs,
  McTabsList,
  McTabsPanel,
  McTabsTrigger,
} from '@/shared/components/ui/mc-tabs'
import { useCan } from '@/shared/hooks/use-can'
import { toReviewError } from '../api/mappers'
import { useReviewQueue } from '../api/queries'
import type {
  ReviewQueueItem,
  ReviewTeamOption,
  ReviewWorkflowOption,
} from '../types'
import { AddPersonDirectlyDialog } from './AddPersonDirectlyDialog'
import { ReviewBulkDecisionDialog } from './ReviewBulkDecisionDialog'
import { ReviewDecisionDialog } from './ReviewDecisionDialog'
import { ReviewHistoryList } from './ReviewHistoryList'
import { ReviewQueueTable } from './ReviewQueueTable'
import { SubmissionAnswersView } from './SubmissionAnswersView'

export type ReviewSubTab = 'queue' | 'history'

interface ReviewPanelProps {
  eventId: string
  eventArchived?: boolean
  workflows?: ReviewWorkflowOption[]
  workflowsLoading?: boolean
  workflowsFailed?: boolean
  teams?: ReviewTeamOption[]
  onRetryWorkflows?: () => void
  // A decision or a direct add moved people: the route refreshes the other features that show them.
  onPeopleChanged?: () => void
  // URL search params composition (data-layer rule 5)
  activeTab?: ReviewSubTab
  onActiveTabChange?: (tab: ReviewSubTab) => void
  selectedWorkflowId?: string
  onWorkflowChange?: (workflowId: string) => void
  selectedStageId?: string
  onStageChange?: (stageId: string) => void
  search?: string
  onSearchChange?: (search: string) => void
  queuePage?: number
  onQueuePageChange?: (page: number) => void
  historyPage?: number
  onHistoryPageChange?: (page: number) => void
}

export function ReviewPanel({
  eventId,
  eventArchived = false,
  workflows = [],
  workflowsLoading = false,
  workflowsFailed = false,
  teams = [],
  onRetryWorkflows,
  onPeopleChanged,
  activeTab: controlledActiveTab,
  onActiveTabChange,
  selectedWorkflowId: controlledWorkflowId,
  onWorkflowChange,
  selectedStageId: controlledStageId,
  onStageChange,
  search: controlledSearch,
  onSearchChange,
  queuePage: controlledQueuePage,
  onQueuePageChange,
  historyPage: controlledHistoryPage,
  onHistoryPageChange,
}: ReviewPanelProps) {
  const canReview = useCan('events.review')
  const canAddDirectly = useCan('events.create') && !eventArchived
  const canReadAnswers = useCan('events.responses.read')
  // The decision history is readable with either permission (the API's review list).
  const canReadHistory = canReview || canReadAnswers

  const [internalActiveTab, setInternalActiveTab] =
    useState<ReviewSubTab>('queue')
  const activeTab = controlledActiveTab ?? internalActiveTab
  const setActiveTab = (tab: ReviewSubTab) => {
    onActiveTabChange?.(tab)
    setInternalActiveTab(tab)
  }

  const [internalWorkflowId, setInternalWorkflowId] = useState<string>(
    () => controlledWorkflowId ?? workflows[0]?.id ?? '',
  )
  const selectedWorkflowId = controlledWorkflowId ?? internalWorkflowId
  const setSelectedWorkflowId = (id: string) => {
    onWorkflowChange?.(id)
    setInternalWorkflowId(id)
  }

  const currentWorkflow = useMemo(
    () => workflows.find((w) => w.id === selectedWorkflowId) ?? workflows[0],
    [workflows, selectedWorkflowId],
  )

  const defaultStageForCurrentWorkflow = useMemo(() => {
    const stages = currentWorkflow?.stages ?? []
    return (stages.find((s) => s.kind === 'review') ?? stages[0])?.id ?? ''
  }, [currentWorkflow])

  const [internalStageId, setInternalStageId] = useState<string>(
    () => controlledStageId ?? defaultStageForCurrentWorkflow,
  )
  const selectedStageId = controlledStageId ?? internalStageId
  const setSelectedStageId = (id: string) => {
    onStageChange?.(id)
    setInternalStageId(id)
  }

  const effectiveStageId = useMemo(() => {
    const stages = currentWorkflow?.stages ?? []
    if (stages.some((s) => s.id === selectedStageId)) {
      return selectedStageId
    }
    return defaultStageForCurrentWorkflow
  }, [currentWorkflow, selectedStageId, defaultStageForCurrentWorkflow])

  const [internalSearch, setInternalSearch] = useState('')
  const search = controlledSearch ?? internalSearch
  const setSearch = (s: string) => {
    onSearchChange?.(s)
    setInternalSearch(s)
  }

  const [internalQueuePage, setInternalQueuePage] = useState(1)
  const queuePage = controlledQueuePage ?? internalQueuePage
  const setQueuePage = (page: number) => {
    onQueuePageChange?.(page)
    setInternalQueuePage(page)
  }

  const [internalHistoryPage, setInternalHistoryPage] = useState(1)
  const historyPage = controlledHistoryPage ?? internalHistoryPage
  const setHistoryPage = (page: number) => {
    onHistoryPageChange?.(page)
    setInternalHistoryPage(page)
  }

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [decidingPerson, setDecidingPerson] = useState<ReviewQueueItem | null>(
    null,
  )
  const [isBulkOpen, setIsBulkOpen] = useState(false)
  const [isDirectAddOpen, setIsDirectAddOpen] = useState(false)
  const [answersPerson, setAnswersPerson] = useState<ReviewQueueItem | null>(
    null,
  )

  const workflowLabelId = useId()
  const stageLabelId = useId()

  // Synchronize queue filters with current selections
  const effectiveQueueFilters = useMemo(
    () => ({
      page: queuePage,
      pageSize: 20,
      workflowId: currentWorkflow?.id,
      stageId: effectiveStageId || undefined,
      search: search.trim() || undefined,
    }),
    [queuePage, currentWorkflow?.id, effectiveStageId, search],
  )

  const queueQuery = useReviewQueue(eventId, effectiveQueueFilters)

  const { data: queueData = [], total: queueTotal = 0 } = queueQuery.data ?? {}

  const selectedPeople = useMemo(
    () => queueData.filter((p) => selectedIds.includes(p.id)),
    [queueData, selectedIds],
  )

  if (workflowsLoading) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <McSkeleton rectangle height={44} className="w-full" />
        <McSkeleton rectangle height={44} className="w-full" />
        <McSkeleton rectangle height={44} className="w-full" />
      </div>
    )
  }

  if (workflowsFailed) {
    return (
      <div className="flex flex-col items-start gap-3">
        <McAlert
          variant="destructive"
          title="Could not load workflows"
          description="The event workflows could not be loaded. Please retry."
        />
        {onRetryWorkflows && (
          <McButton
            variant="secondary"
            onClick={onRetryWorkflows}
            className="min-h-11"
          >
            Retry
          </McButton>
        )}
      </div>
    )
  }

  if (workflows.length === 0) {
    return (
      <EmptyState
        title="No workflows configured"
        description="This event has no workflows yet. Workflows must be configured before review decisions can be made."
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* The page title above is the heading; this one is for screen readers. */}
      <h2 className="sr-only">Review</h2>
      {/* Top Controls Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          {/* Workflow Picker */}
          <div className="flex flex-col gap-1.5">
            <span
              id={workflowLabelId}
              className="paragraph-sm font-medium text-muted-foreground"
            >
              Workflow
            </span>
            <McSelect
              items={workflows.map((wf) => ({
                value: wf.id,
                label: wf.name,
              }))}
              value={currentWorkflow?.id ?? ''}
              onValueChange={(id) => {
                const nextId = id ?? ''
                setSelectedWorkflowId(nextId)
                const nextWf = workflows.find((w) => w.id === nextId)
                const nextDefaultStage =
                  (
                    nextWf?.stages.find((s) => s.kind === 'review') ??
                    nextWf?.stages[0]
                  )?.id ?? ''
                setSelectedStageId(nextDefaultStage)
                setSelectedIds([])
                setQueuePage(1)
              }}
            >
              <McSelectTrigger
                aria-labelledby={workflowLabelId}
                className="min-h-11 w-48"
              >
                <McSelectValue />
              </McSelectTrigger>
              <McSelectContent>
                {workflows.map((wf) => (
                  <McSelectItem key={wf.id} value={wf.id}>
                    {wf.name}
                  </McSelectItem>
                ))}
              </McSelectContent>
            </McSelect>
          </div>

          {/* Stage Picker */}
          {currentWorkflow && currentWorkflow.stages.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span
                id={stageLabelId}
                className="paragraph-sm font-medium text-muted-foreground"
              >
                Stage
              </span>
              <McSelect
                items={currentWorkflow.stages.map((st) => ({
                  value: st.id,
                  label: `${st.name} (${st.kind})`,
                }))}
                value={effectiveStageId}
                onValueChange={(id) => {
                  setSelectedStageId(id ?? '')
                  setSelectedIds([])
                  setQueuePage(1)
                }}
              >
                <McSelectTrigger
                  aria-labelledby={stageLabelId}
                  className="min-h-11 w-56"
                >
                  <McSelectValue />
                </McSelectTrigger>
                <McSelectContent>
                  {currentWorkflow.stages.map((st) => (
                    <McSelectItem key={st.id} value={st.id}>
                      {st.name}{' '}
                      <span className="text-muted-foreground">({st.kind})</span>
                    </McSelectItem>
                  ))}
                </McSelectContent>
              </McSelect>
            </div>
          )}

          {/* Search Input for Queue */}
          {activeTab === 'queue' && (
            <div className="flex flex-col gap-1.5">
              <McInput
                aria-label="Search queue"
                placeholder="Search candidates"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setQueuePage(1)
                }}
                addonStart={<Search className="size-4 text-muted-foreground" />}
                addonEnd={
                  search ? (
                    <McButton
                      type="button"
                      variant="tertiary"
                      size="sm"
                      icon="only"
                      iconDefinition={<X aria-hidden="true" />}
                      aria-label="Clear the search"
                      onClick={() => {
                        setSearch('')
                        setQueuePage(1)
                      }}
                      className="min-h-11 min-w-11"
                    />
                  ) : undefined
                }
                className="min-h-11 w-48 sm:w-60"
              />
            </div>
          )}
        </div>

        {/* HR Direct Add Button */}
        {canAddDirectly && (
          <McButton
            variant="secondary"
            icon="leading"
            iconDefinition={<Plus aria-hidden="true" />}
            onClick={() => setIsDirectAddOpen(true)}
            className="min-h-11 shrink-0 self-start sm:self-auto"
          >
            Add person directly
          </McButton>
        )}
      </div>

      {/* Tabs: Queue & History */}
      <McTabs
        value={activeTab}
        onValueChange={(val: string) => setActiveTab(val as ReviewSubTab)}
      >
        <McTabsList variant="line">
          <McTabsTrigger value="queue">
            {/* Same count badge as the event's Teams tab; the space keeps the accessible name "Queue 3". */}
            Queue <McBadge variant="secondary">{queueTotal}</McBadge>
          </McTabsTrigger>
          {canReadHistory && (
            <McTabsTrigger value="history">History</McTabsTrigger>
          )}
        </McTabsList>

        {/* Queue View */}
        <McTabsPanel value="queue" className="pt-4">
          <div className="flex flex-col gap-4">
            {/* Bulk Toolbar */}
            {canReview && selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <span className="paragraph-sm font-medium text-foreground">
                  {selectedIds.length} candidate
                  {selectedIds.length === 1 ? '' : 's'} selected
                </span>
                <div className="flex gap-2">
                  <McButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedIds([])}
                    className="min-h-11"
                  >
                    Deselect all
                  </McButton>
                  <McButton
                    size="sm"
                    icon="leading"
                    iconDefinition={<UserCheck className="size-4" />}
                    onClick={() => setIsBulkOpen(true)}
                    className="min-h-11"
                  >
                    Decide selected ({selectedIds.length})
                  </McButton>
                </div>
              </div>
            )}

            {/* Queue Content */}
            {queueQuery.isLoading ? (
              <div className="flex flex-col gap-2">
                <McSkeleton rectangle height={44} className="w-full" />
                <McSkeleton rectangle height={44} className="w-full" />
                <McSkeleton rectangle height={44} className="w-full" />
              </div>
            ) : queueQuery.isError ? (
              <div className="flex flex-col items-start gap-3">
                <McAlert
                  variant="destructive"
                  title="Queue could not be loaded"
                  description={toReviewError(queueQuery.error).message}
                />
                <McButton
                  variant="secondary"
                  onClick={() => void queueQuery.refetch()}
                  className="min-h-11"
                >
                  Retry
                </McButton>
              </div>
            ) : queueData.length === 0 ? (
              <EmptyState
                title="Nothing waiting for review"
                description="No one is waiting at this stage right now. Switch stages or workflows to review other candidates."
              />
            ) : (
              <>
                <ReviewQueueTable
                  people={queueData}
                  selectedIds={selectedIds}
                  onSelectionChange={setSelectedIds}
                  onReviewPerson={setDecidingPerson}
                  canReview={canReview && !eventArchived}
                  canReadAnswers={canReadAnswers}
                  onViewAnswers={setAnswersPerson}
                />

                <Pager
                  page={queuePage}
                  pageSize={20}
                  total={queueTotal}
                  unit={{ one: 'person', other: 'people' }}
                  onPageChange={setQueuePage}
                  label="Review queue pagination"
                />
              </>
            )}
          </div>
        </McTabsPanel>

        {/* History View */}
        {canReadHistory && (
          <McTabsPanel value="history" className="pt-4">
            <ReviewHistoryList
              eventId={eventId}
              filters={{ page: historyPage, pageSize: 20 }}
              onFiltersChange={(filters) => setHistoryPage(filters.page)}
            />
          </McTabsPanel>
        )}
      </McTabs>

      {/* Decision Dialog for Single Review */}
      <ReviewDecisionDialog
        open={Boolean(decidingPerson)}
        onOpenChange={(open) => {
          if (!open) {
            setDecidingPerson(null)
          }
        }}
        person={decidingPerson}
        workflow={currentWorkflow}
        onSuccess={() => {
          setSelectedIds((prev) =>
            prev.filter((id) => id !== decidingPerson?.id),
          )
          onPeopleChanged?.()
        }}
      />

      {/* Bulk Decision Dialog */}
      <ReviewBulkDecisionDialog
        open={isBulkOpen}
        onOpenChange={setIsBulkOpen}
        eventId={eventId}
        selectedPeople={selectedPeople}
        workflow={currentWorkflow}
        onComplete={() => {
          setSelectedIds([])
          onPeopleChanged?.()
        }}
      />

      {/* Direct Add Person Dialog (HR) */}
      <AddPersonDirectlyDialog
        open={isDirectAddOpen}
        onOpenChange={setIsDirectAddOpen}
        eventId={eventId}
        workflows={workflows}
        teams={teams}
        onAdded={onPeopleChanged}
      />

      {/* Answers Inspection Dialog */}
      <McDialog
        open={Boolean(answersPerson)}
        onOpenChange={(open) => {
          if (!open) {
            setAnswersPerson(null)
          }
        }}
      >
        <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto">
          <McDialogHeader>
            <McDialogTitle>Application answers</McDialogTitle>
          </McDialogHeader>
          {answersPerson?.sourceSubmissionId && (
            <SubmissionAnswersView
              submissionId={answersPerson.sourceSubmissionId}
            />
          )}
        </McDialogContent>
      </McDialog>
    </div>
  )
}
