import {
  Link,
  createFileRoute,
  notFound,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { ArrowLeft, Rows3 } from 'lucide-react'
import { z } from 'zod'
import { meOptions } from '@/features/auth'
import {
  EventsLoadError,
  eventDetailOptions,
  useEvent,
} from '@/features/events'
import {
  FormBuilderPage,
  FormBuilderSkeleton,
  formDetailOptions,
  useForm,
} from '@/features/forms'
import { personTypeListOptions, usePersonTypes } from '@/features/person-types'
import {
  ResponsesNoAccess,
  ResponsesPanel,
  SubmissionStatusCard,
  submissionListOptions,
} from '@/features/submissions'
import type { SubmissionFilters } from '@/features/submissions'
import { useTeams, teamListOptions } from '@/features/teams'
import { useWorkflows, workflowListOptions } from '@/features/workflows'
import {
  McTabs,
  McTabsList,
  McTabsPanel,
  McTabsTrigger,
} from '@/shared/components/ui/mc-tabs'
import { useCan } from '@/shared/hooks/use-can'
import { ApiError } from '@/shared/types'

const FORM_TABS = ['builder', 'responses'] as const
type FormTab = (typeof FORM_TABS)[number]

const defaultSearch = {
  tab: FORM_TABS[0],
  page: 1,
  pageSize: 20,
  groupByTeam: false,
}

// The open tab lives in the URL, so a link can point at it; the responses list's filters, its page and the
// open submission live there too, so the screen survives a refresh and can be shared. A broken value falls
// back to a working one instead of failing the page.
const formSearchSchema = z.object({
  tab: z.enum(FORM_TABS).default(defaultSearch.tab).catch(defaultSearch.tab),
  page: z.number().int().min(1).default(defaultSearch.page).catch(1),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(defaultSearch.pageSize)
    .catch(defaultSearch.pageSize),
  search: z.string().trim().max(100).optional().catch(undefined),
  current: z.boolean().optional().catch(undefined),
  linked: z.boolean().optional().catch(undefined),
  stageId: z.uuid().optional().catch(undefined),
  teamId: z.uuid().optional().catch(undefined),
  // A calendar day in Algiers time; the request sends its bounds as instants.
  dateFrom: z.iso.date().optional().catch(undefined),
  dateTo: z.iso.date().optional().catch(undefined),
  groupByTeam: z
    .boolean()
    .default(defaultSearch.groupByTeam)
    .catch(defaultSearch.groupByTeam),
  submission: z.uuid().optional().catch(undefined),
})

export const Route = createFileRoute(
  '/dashboard/events/$eventId_/forms/$formId',
)({
  validateSearch: formSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loaderDeps: ({ search }) => ({ tab: search.tab, filters: toFilters(search) }),
  loader: async ({ context, params, deps }) => {
    // Malformed ids cannot name a form: no request needed.
    if (
      !z.uuid().safeParse(params.eventId).success ||
      !z.uuid().safeParse(params.formId).success
    ) {
      throw notFound()
    }
    void context.queryClient.prefetchQuery(workflowListOptions(params.eventId))
    void context.queryClient.prefetchQuery(personTypeListOptions())
    // The responses tab filters by team and by stage, and pages a list: prefetch them only when the member
    // may read answers (the guard has just cached the member).
    const me = context.queryClient.getQueryData(meOptions().queryKey)
    if (
      deps.tab === 'responses' &&
      me?.permissions.includes('events.responses.read')
    ) {
      void context.queryClient.prefetchQuery(teamListOptions(params.eventId))
      void context.queryClient.prefetchQuery(
        submissionListOptions(params.formId, deps.filters),
      )
    }
    try {
      // The event says whether the form can still change: an archived event is read-only.
      const [form] = await Promise.all([
        context.queryClient.ensureQueryData(formDetailOptions(params.formId)),
        context.queryClient.ensureQueryData(eventDetailOptions(params.eventId)),
      ])
      // A form of another event under this event's link is not found here.
      if (form.eventId !== params.eventId) {
        throw notFound()
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw notFound()
      }
      throw error
    }
  },
  pendingComponent: FormBuilderSkeleton,
  errorComponent: FormErrorBoundary,
  component: FormRoute,
})

function FormErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <EventsLoadError
      title="The form could not be loaded"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  )
}

/** The list state the URL holds, as the responses panel and its query expect it. */
function toFilters(search: {
  page: number
  pageSize: number
  search?: string
  current?: boolean
  linked?: boolean
  stageId?: string
  teamId?: string
  dateFrom?: string
  dateTo?: string
}): SubmissionFilters {
  return {
    page: search.page,
    pageSize: search.pageSize,
    search: search.search,
    current: search.current,
    linked: search.linked,
    stageId: search.stageId,
    teamId: search.teamId,
    dateFrom: search.dateFrom,
    dateTo: search.dateTo,
  }
}

function FormRoute() {
  const { eventId, formId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  // The form's workflow picker lists the event's workflows: the route composes both features.
  const workflows = useWorkflows(eventId)
  const personTypes = usePersonTypes()
  const event = useEvent(eventId)
  const form = useForm(formId)
  const canReadResponses = useCan('events.responses.read')
  const tab = search.tab

  return (
    <McTabs
      value={tab}
      onValueChange={(value: FormTab) =>
        // Only the tab changes: the filters stay, the open drawer closes (it belongs to the old tab).
        void navigate({
          search: (prev) => ({ ...prev, tab: value, submission: undefined }),
        })
      }
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/dashboard/events/$eventId"
          params={{ eventId }}
          search={{ tab: 'forms' }}
          className="paragraph-sm inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to the forms
        </Link>
        <McTabsList variant="line">
          <McTabsTrigger value="builder" className="min-h-11">
            Builder
          </McTabsTrigger>
          {canReadResponses && (
            <McTabsTrigger value="responses" className="min-h-11">
              <Rows3 aria-hidden="true" className="size-4" />
              Responses
            </McTabsTrigger>
          )}
        </McTabsList>
      </div>

      <McTabsPanel value="builder">
        <FormBuilderPage
          eventId={eventId}
          formId={formId}
          eventArchived={event.data?.archived === true}
          // The builder offers a team field only on participant workflows: the route joins both features.
          workflows={workflows.data?.map(({ id, name, personTypeId }) => ({
            id,
            name,
            forParticipants:
              personTypes.data?.find((type) => type.id === personTypeId)
                ?.name === 'participant',
          }))}
          queue={<SubmissionStatusCard formId={formId} />}
        />
      </McTabsPanel>
      <McTabsPanel value="responses">
        {canReadResponses ? (
          form.data === undefined ? (
            <FormBuilderSkeleton />
          ) : (
            <ResponsesTab
              eventId={eventId}
              formId={formId}
              formName={form.data.name}
              fields={form.data.fields.slice(0, 3).map(({ key, label }) => ({
                key,
                label,
              }))}
            />
          )
        ) : (
          <ResponsesNoAccess />
        )}
      </McTabsPanel>
    </McTabs>
  )
}

// The responses screen: its fields come from the form, its team and stage filters from their own features.
function ResponsesTab({
  eventId,
  formId,
  formName,
  fields,
}: {
  eventId: string
  formId: string
  formName: string
  fields: { key: string; label: string }[]
}) {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const teams = useTeams(eventId)
  const workflows = useWorkflows(eventId)
  const filters = toFilters(search)
  const groupByTeam = search.groupByTeam

  return (
    <ResponsesPanel
      formId={formId}
      formName={formName}
      fields={fields}
      teams={teams.data?.map(({ id, name }) => ({ id, name }))}
      teamsFailed={teams.isError}
      stages={workflows.data?.flatMap((workflow) =>
        workflow.stages.map(({ id, name }) => ({ id, name })),
      )}
      stagesFailed={workflows.isError}
      filters={filters}
      onFiltersChange={(next: SubmissionFilters) =>
        // The new filters replace the old ones whole, so cleared filters leave the URL.
        void navigate({
          search: (prev) => ({
            tab: 'responses',
            groupByTeam: prev.groupByTeam,
            // The open drawer belongs to the old results: a response may not be in the new ones.
            submission: undefined,
            ...next,
          }),
        })
      }
      openSubmissionId={search.submission}
      onOpenSubmission={(submissionId) =>
        void navigate({
          search: (prev) => ({ ...prev, submission: submissionId }),
        })
      }
      groupByTeam={groupByTeam}
      onGroupByTeamChange={(grouped) =>
        void navigate({
          search: (prev) => ({
            ...prev,
            groupByTeam: grouped || undefined,
          }),
        })
      }
    />
  )
}
