import {
  createFileRoute,
  redirect,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import {
  CheckinPage,
  CheckinPageSkeleton,
  attendanceListOptions,
} from '@/features/checkin'
import { EventsLoadError, eventListOptions, useEvents } from '@/features/events'
import { CHECKIN_SCREENS_VISIBLE } from '@/shared/lib/dashboard-nav'

const defaultSearch = { page: 1, pageSize: 20 } as const

// The open events a volunteer can pick from: one page is plenty for a club.
const pickableEvents = { page: 1, pageSize: 100, includeArchived: false }

// The event and the attendance page live in the URL: a volunteer's phone keeps them on refresh.
const checkinSearchSchema = z.object({
  eventId: z.uuid().optional().catch(undefined),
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
  // The check-in screens are hidden for now: a saved link goes to the dashboard instead of an empty page.
  beforeLoad: () => {
    if (!CHECKIN_SCREENS_VISIBLE) {
      throw redirect({ to: '/dashboard' })
    }
  },
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    // The attendance sits beside the scanner: prefetched with the event; its failure shows inside its panel.
    if (deps.eventId) {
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
  const { eventId, page, pageSize } = Route.useSearch()
  const navigate = Route.useNavigate()
  const events = useEvents(pickableEvents)
  return (
    <CheckinPage
      events={events.data?.data ?? []}
      eventId={eventId}
      filters={{ page, pageSize }}
      // Another event starts at the first attendance page.
      onEventChange={(next) =>
        void navigate({
          search: (prev) => ({ ...prev, eventId: next, page: 1 }),
        })
      }
      onPageChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, page: next }) })
      }
    />
  )
}
