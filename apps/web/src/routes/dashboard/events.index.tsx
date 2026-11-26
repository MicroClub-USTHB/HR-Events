import {
  createFileRoute,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import {
  EVENTS_VIEWS,
  EventsListPage,
  EventsListSkeleton,
  eventListOptions,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'

const defaultSearch = {
  page: 1,
  pageSize: 20,
  includeArchived: false,
  view: 'grid',
} as const

// The list state lives in the URL (shareable, survives a refresh). A broken value falls back instead of failing.
const eventsSearchSchema = z.object({
  page: z.number().int().min(1).default(defaultSearch.page).catch(1),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(defaultSearch.pageSize)
    .catch(defaultSearch.pageSize),
  includeArchived: z
    .boolean()
    .default(defaultSearch.includeArchived)
    .catch(false),
  search: z.string().trim().max(120).optional().catch(undefined),
  phaseId: z.uuid().optional().catch(undefined),
  view: z.enum(EVENTS_VIEWS).default(defaultSearch.view).catch('grid'),
})

export const Route = createFileRoute('/dashboard/events/')({
  validateSearch: eventsSearchSchema,
  // Defaults stay out of the URL: the plain list is just /dashboard/events.
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  // Only the filters: the view is not one, so switching it never reloads the list.
  loaderDeps: ({ search }) => ({
    page: search.page,
    pageSize: search.pageSize,
    includeArchived: search.includeArchived,
    search: search.search,
    phaseId: search.phaseId,
  }),
  loader: ({ context, deps }) => {
    // The phase names are a nicety: their failure must not block the list.
    void context.queryClient.prefetchQuery(phaseListOptions())
    return context.queryClient.ensureQueryData(eventListOptions(deps))
  },
  pendingComponent: EventsPending,
  errorComponent: EventsErrorBoundary,
  component: EventsRoute,
})

function EventsErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <EventsLoadError
      title="The events could not be loaded"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  )
}

function EventsPending() {
  return <EventsListSkeleton view={Route.useSearch().view} />
}

function EventsRoute() {
  const { view, ...filters } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EventsListPage
      filters={filters}
      // A filter change keeps the view; a view change keeps the filters and the page.
      onFiltersChange={(next) => void navigate({ search: { ...next, view } })}
      view={view}
      onViewChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, view: next }) })
      }
      onEventCreated={(event) =>
        void navigate({
          to: '/dashboard/events/$eventId',
          params: { eventId: event.id },
        })
      }
    />
  )
}
