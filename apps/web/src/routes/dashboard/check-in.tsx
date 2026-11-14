import {
  createFileRoute,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import {
  CHECKIN_VIEWS,
  CheckinPage,
  CheckinPageSkeleton,
  attendanceListOptions,
} from '@/features/checkin'
import { EventsLoadError, eventListOptions, useEvents } from '@/features/events'

const defaultSearch = { view: 'scan', page: 1, pageSize: 20 } as const

// The open events a volunteer can pick from: one page is plenty for a club.
const pickableEvents = { page: 1, pageSize: 100, includeArchived: false }

// The event, the tab and the attendance page live in the URL: a volunteer's phone keeps them on refresh.
const checkinSearchSchema = z.object({
  eventId: z.uuid().optional().catch(undefined),
  view: z.enum(CHECKIN_VIEWS).default(defaultSearch.view).catch('scan'),
  page: z.number().int().min(1).default(defaultSearch.page).catch(1),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(defaultSearch.pageSize)
    .catch(defaultSearch.pageSize),
})

export const Route = createFileRoute('/dashboard/check-in')({
  validateSearch: checkinSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    // The attendance is prefetched only when it is on screen; its failure shows inside the tab.
    if (deps.eventId && deps.view === 'attendance') {
      void context.queryClient.prefetchQuery(
        attendanceListOptions(deps.eventId, {
          page: deps.page,
          pageSize: deps.pageSize,
        }),
      )
    }
    return context.queryClient.ensureQueryData(eventListOptions(pickableEvents))
  },
  pendingComponent: CheckinPageSkeleton,
  errorComponent: CheckinErrorBoundary,
  component: CheckinRoute,
})

function CheckinErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <EventsLoadError
      title="The events could not be loaded"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  )
}

function CheckinRoute() {
  const { eventId, view, page, pageSize } = Route.useSearch()
  const navigate = Route.useNavigate()
  const events = useEvents(pickableEvents)
  return (
    <CheckinPage
      events={events.data?.data ?? []}
      eventId={eventId}
      view={view}
      filters={{ page, pageSize }}
      // Another event starts at the first attendance page.
      onEventChange={(next) =>
        void navigate({
          search: (prev) => ({ ...prev, eventId: next, page: 1 }),
        })
      }
      onViewChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, view: next }) })
      }
      onPageChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, page: next }) })
      }
    />
  )
}
