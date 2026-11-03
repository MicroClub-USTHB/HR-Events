import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/check-in')({
  component: CheckinPage,
})

function CheckinPage() {
  return <h1 className="header-xs sm:header-sm text-foreground">Check-in</h1>
}
