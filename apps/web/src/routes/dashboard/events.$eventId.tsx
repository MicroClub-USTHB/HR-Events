import {
  createFileRoute,
  notFound,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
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
import { ApiError } from '@/shared/types'

const defaultSearch = { tab: EVENT_TABS[0] }

// The open tab lives in the URL, so a link can point at it; an unknown tab falls back to the first.
const eventSearchSchema = z.object({
  tab: z.enum(EVENT_TABS).default(defaultSearch.tab).catch(defaultSearch.tab),
})

export const Route = createFileRoute('/dashboard/events/$eventId')({
  validateSearch: eventSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loader: async ({ context, params }) => {
    // A malformed id cannot name an event: no request needed.
    if (!z.uuid().safeParse(params.eventId).success) {
      throw notFound()
    }
    void context.queryClient.prefetchQuery(phaseListOptions())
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

function EventRoute() {
  const { eventId } = Route.useParams()
  const { tab } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EventDetailPage
      eventId={eventId}
      tab={tab}
      onTabChange={(next) => void navigate({ search: { tab: next } })}
    />
  )
}
