import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/settings')({
  component: SettingsPage,
})

function SettingsPage() {
  return <h1 className="header-xs sm:header-sm text-foreground">Settings</h1>
}
