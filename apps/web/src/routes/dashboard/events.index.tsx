import {
  createFileRoute,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import {
  EventsListPage,
  EventsListSkeleton,
  eventListOptions,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'

const defaultSearch = { page: 1, pageSize: 20, includeArchived: false }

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
})

export const Route = createFileRoute('/dashboard/events/')({
  validateSearch: eventsSearchSchema,
  // Defaults stay out of the URL: the plain list is just /dashboard/events.
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    // The phase names are a nicety: their failure must not block the list.
    void context.queryClient.prefetchQuery(phaseListOptions())
    return context.queryClient.ensureQueryData(eventListOptions(deps))
  },
  pendingComponent: EventsListSkeleton,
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

function EventsRoute() {
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EventsListPage
      filters={filters}
      onFiltersChange={(next) => void navigate({ search: next })}
      onEventCreated={(event) =>
        void navigate({
          to: '/dashboard/events/$eventId',
          params: { eventId: event.id },
        })
      }
    />
  )
}
