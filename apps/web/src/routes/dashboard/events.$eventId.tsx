import {
  createFileRoute,
  notFound,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { z } from 'zod'
import {
  EVENT_TABS,
  EventDetailPage,
  EventDetailSkeleton,
  EventNotFound,
  eventDetailOptions,
  EventsLoadError,
} from '@/features/events'
import type { EventTabPanels, HrEvent } from '@/features/events'
import { meOptions } from '@/features/auth'
import { PersonCheckinCode } from '@/features/checkin'
import { CHECKIN_SCREENS_VISIBLE } from '@/shared/lib/dashboard-nav'
import { DiscordPanel, eventDiscordOptions } from '@/features/discord'
import { FormsPanel, formListOptions } from '@/features/forms'
import {
  EmailSendingPanel,
  EventEmailsPanel,
  SEND_PERMISSION,
  SEND_STATUSES,
  TEMPLATE_KINDS,
  TEMPLATE_READ_PERMISSIONS,
  emailTemplateListOptions,
} from '@/features/email-templates'
import {
  PeoplePanel,
  PeopleSummaryCard,
  TeamMembers,
  peopleKeys,
  peopleListOptions,
  progressByTeam,
  useEveryone,
  usePeopleSummary,
} from '@/features/people'
import type { PeopleFilters } from '@/features/people'
import { personTypeListOptions, usePersonTypes } from '@/features/person-types'
import {
  TeamsCount,
  TeamsPanel,
  TeamsSummary,
  teamListOptions,
  useAddTeamComment,
  useAddTeamNote,
  useTeams,
} from '@/features/teams'
import {
  EventPersonStageHistory,
  WorkflowsPanel,
  WorkflowsSetupCard,
  useWorkflows,
  workflowListOptions,
  workflowsKeys,
} from '@/features/workflows'
import {
  MemberDecisionButtons,
  ReviewPanel,
  TeamDecisionBar,
  SubmissionAnswersView,
  TeamDecisionScope,
  TeamsBulkBar,
  useReviewQueue,
} from '@/features/review'
import { AttentionList } from '@/shared/components/common/AttentionList'
import { useCan } from '@/shared/hooks/use-can'
import { ApiError } from '@/shared/types'

const defaultSearch = {
  tab: EVENT_TABS[0],
  page: 1,
  pageSize: 20,
  mismatchPage: 1,
  template: TEMPLATE_KINDS[0],
  deliveryKind: TEMPLATE_KINDS[0],
  deliveryPage: 1,
}

// The open tab lives in the URL, so a link can point at it; an unknown tab falls back to the first.
// The People tab's list state and open person live there too, and so do the Emails tab's template kind and
// its delivery filters.
// Changing tab drops them (see onTabChange). A broken value falls back instead of failing.
const eventSearchSchema = z.object({
  tab: z.enum(EVENT_TABS).default(defaultSearch.tab).catch(defaultSearch.tab),
  page: z.number().int().min(1).default(defaultSearch.page).catch(1),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(defaultSearch.pageSize)
    .catch(defaultSearch.pageSize),
  search: z.string().trim().max(120).optional().catch(undefined),
  teamId: z.uuid().optional().catch(undefined),
  personTypeId: z.uuid().optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  mismatchPage: z
    .number()
    .int()
    .min(1)
    .default(defaultSearch.mismatchPage)
    .catch(defaultSearch.mismatchPage),
  template: z
    .enum(TEMPLATE_KINDS)
    .default(defaultSearch.template)
    .catch(defaultSearch.template),
  deliveryKind: z
    .enum(TEMPLATE_KINDS)
    .default(defaultSearch.deliveryKind)
    .catch(defaultSearch.deliveryKind),
  deliveryStatus: z.enum(SEND_STATUSES).optional().catch(undefined),
  deliveryPage: z
    .number()
    .int()
    .min(1)
    .default(defaultSearch.deliveryPage)
    .catch(defaultSearch.deliveryPage),
  reviewTab: z.enum(['queue', 'history']).optional().catch(undefined),
  reviewWorkflowId: z.string().optional().catch(undefined),
  reviewStageId: z.string().optional().catch(undefined),
  reviewSearch: z.string().trim().max(120).optional().catch(undefined),
  reviewPage: z.number().int().min(1).optional().catch(undefined),
  reviewHistoryPage: z.number().int().min(1).optional().catch(undefined),
  // Set right after the event is created: the overview shows the setup card until it is answered.
  setup: z.boolean().optional().catch(undefined),
})

export const Route = createFileRoute('/dashboard/events/$eventId')({
  validateSearch: eventSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loaderDeps: ({
    search: { tab, page, pageSize, search, teamId, personTypeId },
  }) => ({
    tab,
    people: { page, pageSize, search, teamId, personTypeId },
  }),
  loader: async ({ context, params, deps }) => {
    // A malformed id cannot name an event: no request needed.
    if (!z.uuid().safeParse(params.eventId).success) {
      throw notFound()
    }
    void context.queryClient.prefetchQuery(teamListOptions(params.eventId))
    if (deps.tab === 'forms') {
      void context.queryClient.prefetchQuery(formListOptions(params.eventId))
    }
    if (
      deps.tab === 'forms' ||
      deps.tab === 'workflows' ||
      deps.tab === 'reviews'
    ) {
      void context.queryClient.prefetchQuery(
        workflowListOptions(params.eventId),
      )
    }
    if (deps.tab === 'discord') {
      void context.queryClient.prefetchQuery(
        eventDiscordOptions(params.eventId),
      )
    }
    if (
      deps.tab === 'people' ||
      deps.tab === 'emails' ||
      deps.tab === 'workflows'
    ) {
      void context.queryClient.prefetchQuery(personTypeListOptions())
    }
    if (deps.tab === 'people') {
      void context.queryClient.prefetchQuery(
        peopleListOptions(params.eventId, deps.people),
      )
    }
    // The dashboard guard has just cached the member: no request for the templates the API would refuse.
    const me = context.queryClient.getQueryData(meOptions().queryKey)
    if (
      deps.tab === 'emails' &&
      TEMPLATE_READ_PERMISSIONS.some((p) => me?.permissions.includes(p))
    ) {
      void context.queryClient.prefetchQuery(
        emailTemplateListOptions(params.eventId),
      )
    }
    // The sending composer picks one of the event's workflows; only a member who may send sees it.
    if (deps.tab === 'emails' && me?.permissions.includes(SEND_PERMISSION)) {
      void context.queryClient.prefetchQuery(
        workflowListOptions(params.eventId),
      )
    }
    try {
      await context.queryClient.ensureQueryData(
        eventDetailOptions(params.eventId),
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw notFound()
      }
      throw error
    }
  },
  pendingComponent: EventDetailSkeleton,
  notFoundComponent: EventNotFound,
  errorComponent: EventErrorBoundary,
  component: EventRoute,
})

function EventErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <EventsLoadError
      title="The event could not be loaded"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  )
}

// The event page belongs to the events feature; the other tabs come from their own features.
const panels: EventTabPanels = {
  people: {
    render: (event) => <PeopleTab event={event} />,
    // Shown only to members who may read people, like the People section itself.
    overview: (event) => <NeedsAttention event={event} />,
  },
  teams: {
    render: (event) => <TeamsTab event={event} />,
    badge: (event) => <TeamsCount eventId={event.id} />,
    overview: (event, openTab) => (
      <TeamsSummary eventId={event.id} onOpen={openTab} />
    ),
  },
  reviews: {
    render: (event) => <ReviewsTab event={event} />,
  },
  forms: {
    render: (event) => <FormsTab event={event} />,
  },
  emails: {
    render: (event) => (
      <EmailsTab eventId={event.id} eventArchived={event.archived} />
    ),
  },
  workflows: {
    render: (event) => <WorkflowsTab event={event} />,
  },
  discord: {
    render: (event) => <DiscordPanel eventId={event.id} />,
  },
}

// A team's members come from the people feature; the route tells them where each one stands (the workflow stages)
// and which teams they can be moved to, so no feature imports another.
function TeamsTab({ event }: { event: HrEvent }) {
  const workflows = useWorkflows(event.id)
  const teams = useTeams(event.id)
  const canEdit = useCan('events.create')
  const canReadAnswers = useCan('events.responses.read', 'events.create')
  const queryClient = useQueryClient()
  const everyone = useEveryone(event.id)
  const addNote = useAddTeamNote()
  const stages = Object.fromEntries(
    (workflows.data ?? []).flatMap((workflow) =>
      workflow.stages.map(({ id, name, kind }) => [id, { name, kind }]),
    ),
  )

  // Cheap (a few passes over the event's people), so it is not cached; it follows the people and the workflows.
  const progress =
    everyone.data && workflows.data
      ? progressByTeam(
          everyone.data,
          Object.fromEntries(
            Object.entries(stages).map(([id, { kind }]) => [id, kind]),
          ),
        )
      : undefined

  return (
    <TeamsPanel
      eventId={event.id}
      eventArchived={event.archived}
      progress={progress}
      bulkBar={(selectedIds, clear) => (
        <TeamsBulkBar
          eventId={event.id}
          readOnly={event.archived}
          teams={selectedIds.map((id) => ({
            id,
            name: teams.data?.find((team) => team.id === id)?.name ?? '',
            waiting: progress?.[id]?.waiting ?? [],
            answered: progress?.[id]?.answered ?? [],
          }))}
          onDecided={(teamId, { outcome, note, names }) => {
            const verb = decisionVerb(outcome)
            addNote.mutate({
              teamId,
              body: `${verb}: ${names.join(', ')}.${note === '' ? '' : ` Note: ${note}`}`,
            })
          }}
          onDone={() => {
            clear()
            void queryClient.invalidateQueries({ queryKey: peopleKeys.all })
            void queryClient.invalidateQueries({
              queryKey: workflowsKeys.occupancies(),
            })
            void queryClient.invalidateQueries({
              queryKey: workflowsKeys.histories(),
            })
          }}
        />
      )}
      members={(teamId, tools) => (
        <TeamReview event={event} teamId={teamId} onTeamDecided={tools.next}>
          <TeamMembers
            eventId={event.id}
            teamId={teamId}
            stages={workflows.data ? stages : undefined}
            teams={teams.data?.map(({ id, name }) => ({ id, name }))}
            editable={canEdit && !event.archived}
            actions={(members) => (
              <TeamDecisionBar members={members} shortcuts />
            )}
            memberAnswers={
              canReadAnswers
                ? (id) => <SubmissionAnswersView submissionId={id} />
                : undefined
            }
            memberActions={(member) => (
              <MemberDecisionButtons member={member} />
            )}
          />
        </TeamReview>
      )}
    />
  )
}

// How a decision opens its team note: the timeline colours the entry by this word.
function decisionVerb(outcome: string) {
  return outcome === 'reopened'
    ? 'Back to review'
    : (outcome[0]?.toUpperCase() ?? '') + outcome.slice(1)
}

// Deciding a team: every decision keeps HR's note as its reason, and the same note is added to the team's notes
// ("Accepted Lina, Yacine: ...") with the author's name, so the next reviewer sees who decided what and why.
function TeamReview({
  event,
  teamId,
  onTeamDecided,
  children,
}: {
  event: HrEvent
  teamId: string
  /** The whole team got its decision: the workspace moves on to the next team. */
  onTeamDecided: () => void
  children: ReactNode
}) {
  const queryClient = useQueryClient()
  const addComment = useAddTeamComment(teamId)
  return (
    <TeamDecisionScope
      eventId={event.id}
      readOnly={event.archived}
      onDecided={({ outcome, note, names, scope }) => {
        void queryClient.invalidateQueries({ queryKey: peopleKeys.all })
        void queryClient.invalidateQueries({
          queryKey: workflowsKeys.occupancies(),
        })
        void queryClient.invalidateQueries({
          queryKey: workflowsKeys.histories(),
        })
        const verb = decisionVerb(outcome)
        addComment.mutate(
          `${verb}: ${names.join(', ')}.${note === '' ? '' : ` Note: ${note}`}`,
        )
        if (scope === 'team') {
          onTeamDecided()
        }
      }}
    >
      {children}
    </TeamDecisionScope>
  )
}

// The workflows and teams are passed to the review tab, and a decision refreshes the people and
// stage views it moved someone out of: the route composes the features.
function ReviewsTab({ event }: { event: HrEvent }) {
  const queryClient = useQueryClient()
  const workflows = useWorkflows(event.id)
  const teams = useTeams(event.id)
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <ReviewPanel
      eventId={event.id}
      eventArchived={event.archived}
      workflows={workflows.data}
      workflowsLoading={workflows.isPending}
      workflowsFailed={workflows.isError}
      activeTab={search.reviewTab}
      onActiveTabChange={(tab) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            reviewTab: tab === 'queue' ? undefined : tab,
          }),
          replace: true,
          resetScroll: false,
        })
      }
      selectedWorkflowId={search.reviewWorkflowId}
      onWorkflowChange={(workflowId) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            reviewWorkflowId: workflowId || undefined,
            reviewStageId: undefined,
            reviewPage: undefined,
          }),
          replace: true,
          resetScroll: false,
        })
      }
      selectedStageId={search.reviewStageId}
      onStageChange={(stageId) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            reviewStageId: stageId || undefined,
            reviewPage: undefined,
          }),
          replace: true,
          resetScroll: false,
        })
      }
      search={search.reviewSearch}
      onSearchChange={(s) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            reviewSearch: s || undefined,
            reviewPage: undefined,
          }),
          replace: true,
          resetScroll: false,
        })
      }
      queuePage={search.reviewPage}
      onQueuePageChange={(page) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            reviewPage: page === 1 ? undefined : page,
          }),
          replace: true,
          resetScroll: false,
        })
      }
      historyPage={search.reviewHistoryPage}
      onHistoryPageChange={(page) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            reviewHistoryPage: page === 1 ? undefined : page,
          }),
          replace: true,
          resetScroll: false,
        })
      }
      onPeopleChanged={() => {
        void queryClient.invalidateQueries({ queryKey: peopleKeys.all })
        void queryClient.invalidateQueries({
          queryKey: workflowsKeys.occupancies(),
        })
        void queryClient.invalidateQueries({
          queryKey: workflowsKeys.histories(),
        })
      }}
      teams={teams.data}
      onRetryWorkflows={() => void workflows.refetch()}
    />
  )
}

// The workflows name person types: the route composes both features.
function WorkflowsTab({ event }: { event: HrEvent }) {
  const personTypes = usePersonTypes()
  return (
    <WorkflowsPanel
      eventId={event.id}
      eventArchived={event.archived}
      personTypes={personTypes.data}
      personTypesFailed={personTypes.isError}
    />
  )
}

// A form targets one of the event's workflows: the route composes both features.
function FormsTab({ event }: { event: HrEvent }) {
  const workflows = useWorkflows(event.id)
  return (
    <FormsPanel
      eventId={event.id}
      eventArchived={event.archived}
      workflows={workflows.data}
    />
  )
}

// The email templates name person types and a send targets one of the event's workflows: the route composes
// those features.
function EmailsTab({
  eventId,
  eventArchived,
}: {
  eventId: string
  eventArchived: boolean
}) {
  const personTypes = usePersonTypes()
  const workflows = useWorkflows(eventId)
  const { template, deliveryKind, deliveryStatus, deliveryPage } =
    Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EmailSendingPanel
      aside={
        <EventEmailsPanel
          eventId={eventId}
          eventArchived={eventArchived}
          personTypes={personTypes.data}
          kind={template}
          onKindChange={(next) =>
            void navigate({
              search: (prev) => ({ ...prev, template: next }),
              replace: true,
              resetScroll: false,
            })
          }
        />
      }
      eventId={eventId}
      workflows={workflows.data}
      workflowsFailed={workflows.isError}
      filters={{
        kind: deliveryKind,
        status: deliveryStatus,
        page: deliveryPage,
      }}
      onFiltersChange={(filters) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            deliveryKind: filters.kind,
            deliveryStatus: filters.status,
            deliveryPage: filters.page,
          }),
          replace: true,
          resetScroll: false,
        })
      }
    />
  )
}

// Route-level composition: the People tab names teams and person types, and shows each person's stage
// history; those belong to other features.
function PeopleTab({ event }: { event: HrEvent }) {
  const { page, pageSize, search, teamId, personTypeId, person, mismatchPage } =
    Route.useSearch()
  const navigate = Route.useNavigate()
  const teams = useTeams(event.id)
  const personTypes = usePersonTypes()

  return (
    <PeoplePanel
      eventId={event.id}
      eventArchived={event.archived}
      filters={{ page, pageSize, search, teamId, personTypeId }}
      // The new filters replace the old ones whole, so a cleared filter leaves the URL.
      onFiltersChange={(filters: PeopleFilters) =>
        void navigate({
          search: (prev) => ({
            tab: prev.tab,
            person: prev.person,
            mismatchPage: prev.mismatchPage,
            ...filters,
          }),
        })
      }
      openPersonId={person}
      onClosePerson={() =>
        void navigate({ search: (prev) => ({ ...prev, person: undefined }) })
      }
      mismatchPage={mismatchPage}
      onMismatchPageChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, mismatchPage: next }) })
      }
      teams={teams.data}
      teamsFailed={teams.isError}
      personTypes={personTypes.data}
      personTypesFailed={personTypes.isError}
      personExtra={({ id, sourceSubmissionId }) => (
        <>
          <PersonAnswers submissionId={sourceSubmissionId} />
          {CHECKIN_SCREENS_VISIBLE && <PersonCheckinCode eventPersonId={id} />}
          <EventPersonStageHistory eventId={event.id} eventPersonId={id} />
        </>
      )}
    />
  )
}

// What the person sent on the form, for the people drawer. Reading answers needs a responses permission.
function PersonAnswers({ submissionId }: { submissionId: string | null }) {
  const canRead = useCan('events.responses.read', 'events.create')
  if (!canRead) {
    return null
  }
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4">
      <h3 className="paragraph-md font-semibold text-foreground">
        What they sent
      </h3>
      {submissionId ? (
        <SubmissionAnswersView submissionId={submissionId} />
      ) : (
        <p className="paragraph-sm text-muted-foreground">
          Added by hand: there is no form answer.
        </p>
      )}
    </section>
  )
}

// The overview's headcount reads the person types and the event's workflows: the route composes the features.
function OverviewSummary({ event }: { event: HrEvent }) {
  const personTypes = usePersonTypes()
  const workflows = useWorkflows(event.id)
  const navigate = Route.useNavigate()
  return (
    <PeopleSummaryCard
      eventId={event.id}
      personTypes={personTypes.data}
      workflows={workflows.data?.map((workflow) => ({
        id: workflow.id,
        name: workflow.name,
        stages: workflow.stages.map((stage) => ({
          id: stage.id,
          name: stage.name,
        })),
      }))}
      onOpenPeople={() => void navigate({ search: { tab: 'people' } })}
    />
  )
}

// What waits on HR in this event, from the people summary and the review queue.
function NeedsAttention({ event }: { event: HrEvent }) {
  const summary = usePeopleSummary(event.id)
  const queue = useReviewQueue(event.id, { page: 1, pageSize: 1 })
  const navigate = Route.useNavigate()
  return (
    <AttentionList
      items={[
        {
          key: 'review',
          count: queue.data?.total ?? 0,
          label: 'responses waiting for a decision',
          onOpen: () => void navigate({ search: { tab: 'reviews' } }),
        },
        {
          key: 'mismatches',
          count: summary.data?.unresolvedMismatches ?? 0,
          label: 'people with an identity mismatch to resolve',
          onOpen: () => void navigate({ search: { tab: 'people' } }),
        },
      ]}
    />
  )
}

function EventRoute() {
  const { eventId } = Route.useParams()
  const { tab, setup } = Route.useSearch()
  const navigate = Route.useNavigate()
  const canReadPeople = useCan(
    'events.create',
    'events.review',
    'events.responses.read',
  )
  return (
    <EventDetailPage
      eventId={eventId}
      tab={tab}
      summary={
        canReadPeople ? (event) => <OverviewSummary event={event} /> : undefined
      }
      onTabChange={(next) =>
        // Template kind and delivery kind carry over; the delivery status and page and the People tab's list state are dropped. Review params are preserved when staying on or returning to reviews.
        void navigate({
          search: (prev) => ({
            tab: next,
            template: prev.template,
            deliveryKind: prev.deliveryKind,
            reviewTab: prev.reviewTab,
            reviewWorkflowId: prev.reviewWorkflowId,
            reviewStageId: prev.reviewStageId,
            reviewSearch: prev.reviewSearch,
            reviewPage: prev.reviewPage,
            reviewHistoryPage: prev.reviewHistoryPage,
          }),
        })
      }
      panels={panels}
      banner={
        setup ? (
          <WorkflowsSetupCard
            eventId={eventId}
            onConfirm={() =>
              void navigate({
                search: (prev) => ({ ...prev, setup: undefined }),
                replace: true,
              })
            }
            onEdit={() => void navigate({ search: { tab: 'workflows' } })}
          />
        ) : undefined
      }
    />
  )
}
