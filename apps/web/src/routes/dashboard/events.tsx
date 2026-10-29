import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/events')({
  component: EventsPage,
})

function EventsPage() {
  return <h1 className="header-xs sm:header-sm text-foreground">Events</h1>
}
