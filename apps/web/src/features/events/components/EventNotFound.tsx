import { Link } from '@tanstack/react-router'
import { CalendarX } from 'lucide-react'
import { EmptyState } from '@/shared/components/common/EmptyState'

// A wrong or outdated link: the id is malformed, or no event has it.
export function EventNotFound() {
  return (
    <EmptyState
      icon={<CalendarX />}
      title="This event does not exist"
      description="The link may be wrong, or the event was removed."
      action={
        <Link
          to="/dashboard/events"
          className="paragraph-sm flex min-h-11 items-center font-medium text-foreground underline"
        >
          Back to the events
        </Link>
      }
    />
  )
}
