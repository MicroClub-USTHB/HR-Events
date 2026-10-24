import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/check-in')({
  component: CheckinPage,
})

function CheckinPage() {
  return <h1 className="header-md text-foreground">Check-in</h1>
}
