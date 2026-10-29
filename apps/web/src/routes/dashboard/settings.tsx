import { createFileRoute, useRouter } from '@tanstack/react-router'
import { EventPhasesSettings, phaseListOptions } from '@/features/events'
import { DashboardError } from '@/shared/components/common/DashboardError'

export const Route = createFileRoute('/dashboard/settings')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(phaseListOptions()),
  errorComponent: SettingsErrorBoundary,
  component: SettingsPage,
})

function SettingsErrorBoundary({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <DashboardError error={error} onRetry={() => void router.invalidate()} />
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
