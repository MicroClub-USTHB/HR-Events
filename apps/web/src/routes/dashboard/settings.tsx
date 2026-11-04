import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  EventPhasesSettings,
  EventPhasesSkeleton,
  phaseListOptions,
  EventsLoadError,
} from '@/features/events'

export const Route = createFileRoute('/dashboard/settings')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(phaseListOptions()),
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
    </div>
  )
}

function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="header-xs sm:header-sm text-foreground">Settings</h1>
      <EventPhasesSettings />
    </div>
  )
}
