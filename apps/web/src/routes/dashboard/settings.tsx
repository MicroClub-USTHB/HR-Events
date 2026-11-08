import { createFileRoute, useRouter } from '@tanstack/react-router'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { McCard } from '@/shared/components/ui/mc-card'
import {
  EventPhasesSettings,
  EventPhasesSkeleton,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'
import {
  PersonTypesSettings,
  PersonTypesSkeleton,
  personTypeListOptions,
} from '@/features/person-types'

export const Route = createFileRoute('/dashboard/settings')({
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
      description="The lists every event shares: phases and person types."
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
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader />
      <McCard>
        <EventPhasesSettings />
      </McCard>
      <McCard>
        <PersonTypesSettings />
      </McCard>
    </div>
  )
}
