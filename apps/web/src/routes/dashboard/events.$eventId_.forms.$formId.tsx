import { createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { z } from 'zod'
import { EventsLoadError } from '@/features/events'
import {
  FormBuilderPage,
  FormBuilderSkeleton,
  formDetailOptions,
} from '@/features/forms'
import { useWorkflows, workflowListOptions } from '@/features/workflows'
import { ApiError } from '@/shared/types'

// The form builder: its own page (not nested in the event page), still inside the events area's guard.
export const Route = createFileRoute(
  '/dashboard/events/$eventId_/forms/$formId',
)({
  loader: async ({ context, params }) => {
    // Malformed ids cannot name a form: no request needed.
    if (
      !z.uuid().safeParse(params.eventId).success ||
      !z.uuid().safeParse(params.formId).success
    ) {
      throw notFound()
    }
    void context.queryClient.prefetchQuery(workflowListOptions(params.eventId))
    try {
      const form = await context.queryClient.ensureQueryData(
        formDetailOptions(params.formId),
      )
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

function FormRoute() {
  const { eventId, formId } = Route.useParams()
  // The form's workflow picker lists the event's workflows: the route composes both features.
  const workflows = useWorkflows(eventId)
  return (
    <FormBuilderPage
      eventId={eventId}
      formId={formId}
      workflows={workflows.data}
    />
  )
}
