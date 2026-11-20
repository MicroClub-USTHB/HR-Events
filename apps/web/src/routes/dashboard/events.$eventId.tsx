import {
  createFileRoute,
  notFound,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import {
  EVENT_TABS,
  EventDetailPage,
  EventDetailSkeleton,
  EventNotFound,
  eventDetailOptions,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'
import type { EventTabPanels, HrEvent } from '@/features/events'
import { meOptions } from '@/features/auth'
import { PersonCheckinCode } from '@/features/checkin'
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
  TeamMembers,
  peopleKeys,
  peopleListOptions,
} from '@/features/people'
import type { PeopleFilters } from '@/features/people'
import { personTypeListOptions, usePersonTypes } from '@/features/person-types'
import {
  TeamsCount,
  TeamsPanel,
  TeamsSummary,
  teamListOptions,
  useTeams,
} from '@/features/teams'
import {
  EventPersonStageHistory,
  WorkflowsPanel,
  useWorkflows,
  workflowListOptions,
  workflowsKeys,
} from '@/features/workflows'
import { ReviewPanel } from '@/features/review'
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
    void context.queryClient.prefetchQuery(phaseListOptions())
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
  },
  teams: {
    render: (event) => (
      <TeamsPanel
        eventId={event.id}
        eventArchived={event.archived}
        members={(teamId) => <TeamMembers eventId={event.id} teamId={teamId} />}
      />
    ),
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
    <div className="flex flex-col gap-8">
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
      <EmailSendingPanel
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
    </div>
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
      personExtra={(eventPersonId) => (
        <>
          <PersonCheckinCode eventPersonId={eventPersonId} />
          <EventPersonStageHistory
            eventId={event.id}
            eventPersonId={eventPersonId}
          />
        </>
      )}
    />
  )
}

function EventRoute() {
  const { eventId } = Route.useParams()
  const { tab } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EventDetailPage
      eventId={eventId}
      tab={tab}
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
    />
  )
}
