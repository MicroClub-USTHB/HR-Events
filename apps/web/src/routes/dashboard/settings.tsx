import { createFileRoute, useRouter } from '@tanstack/react-router'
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

function SettingsPending() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="header-xs sm:header-sm text-foreground">Settings</h1>
      <EventPhasesSkeleton />
      <PersonTypesSkeleton />
    </div>
  )
}

function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="header-xs sm:header-sm text-foreground">Settings</h1>
      <EventPhasesSettings />
      <PersonTypesSettings />
    </div>
  )
}
