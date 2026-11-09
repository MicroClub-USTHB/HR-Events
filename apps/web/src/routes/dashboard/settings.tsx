import {
  createFileRoute,
  stripSearchParams,
  useRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { McCard } from '@/shared/components/ui/mc-card'
import {
  EventPhasesSettings,
  EventPhasesSkeleton,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'
import {
  EmailTemplatesSettings,
  TEMPLATE_KINDS,
} from '@/features/email-templates'
import {
  PersonTypesSettings,
  PersonTypesSkeleton,
  personTypeListOptions,
  usePersonTypes,
} from '@/features/person-types'

const defaultSearch = { template: TEMPLATE_KINDS[0] }

// The email template on screen lives in the URL, so a link can point at it; an unknown one falls back to the first.
const settingsSearchSchema = z.object({
  template: z
    .enum(TEMPLATE_KINDS)
    .default(defaultSearch.template)
    .catch(defaultSearch.template),
})

export const Route = createFileRoute('/dashboard/settings')({
  validateSearch: settingsSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  // Both lists load in parallel. The page waits for the phases only: the person types are prefetched,
  // which never throws, so a failure there stays in its own section (error and retry) and the phases still show.
  loader: async ({ context }) => {
    void context.queryClient.prefetchQuery(personTypeListOptions())
    await context.queryClient.ensureQueryData(phaseListOptions())
  },
  pendingComponent: SettingsPending,
  errorComponent: SettingsErrorBoundary,
  component: SettingsPage,
})

function SettingsErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <EventsLoadError
      title="The settings could not be loaded"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  )
}

function SettingsHeader() {
  return (
    <PageHeader
      eyebrow="Manage"
      title="Settings"
      description="What every event shares: phases, person types and default emails."
    />
  )
}

function SettingsPending() {
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader />
      <McCard>
        <EventPhasesSkeleton />
      </McCard>
      <McCard>
        <PersonTypesSkeleton />
      </McCard>
    </div>
  )
}

function SettingsPage() {
  // The email templates name person types; the route hands the list over (a feature never imports another).
  const personTypes = usePersonTypes()
  const { template } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader />
      <McCard>
        <EventPhasesSettings />
      </McCard>
      <McCard>
        <PersonTypesSettings />
      </McCard>
      {/* Renders its own card, and nothing for members who may not read templates. */}
      <EmailTemplatesSettings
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
    </div>
  )
}
