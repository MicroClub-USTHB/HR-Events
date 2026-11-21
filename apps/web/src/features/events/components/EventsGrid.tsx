import { Link } from '@tanstack/react-router'
import { CalendarDays, Layers, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { McCard } from '@/shared/components/ui/mc-card'
import { formatDateTime } from '../lib/date'
import { phaseNameOf } from '../lib/phase-name'
import type { EventPhase, HrEvent } from '../types'
import { EventStatusBadge } from './EventStatusBadge'

interface EventsGridProps {
  events: HrEvent[]
  /** Undefined while the phase list is loading or failed to load. */
  phases: EventPhase[] | undefined
  phasesFailed?: boolean
}

// One card per event. The name is the only link, stretched over the whole card so the card is one large target.
export function EventsGrid({
  events,
  phases,
  phasesFailed = false,
}: EventsGridProps) {
  return (
    <ul
      aria-label="Events"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {events.map((event) => (
        <li key={event.id} className="flex">
          <McCard interactive className="relative gap-3">
            <div className="flex items-start justify-between gap-3">
              <h2 className="header-xs min-w-0 break-words text-foreground">
                <Link
                  to="/dashboard/events/$eventId"
                  params={{ eventId: event.id }}
                  className="outline-none after:absolute after:inset-0 after:rounded-lg"
                >
                  {event.name}
                </Link>
              </h2>
              <EventStatusBadge archived={event.archived} />
            </div>

            <dl className="paragraph-sm flex flex-col gap-2 text-muted-foreground">
              <CardFact icon={<Layers aria-hidden="true" />} label="Phase">
                {phaseNameOf(event.phaseId, phases, phasesFailed)}
              </CardFact>
              <CardFact
                icon={<CalendarDays aria-hidden="true" />}
                label="Dates"
              >
                {formatDateTime(event.startsAt)}{' '}
                {/* The same dash as the event page header; screen readers read "to" instead. */}
                <span aria-hidden="true">–</span>
                <span className="sr-only">to</span>{' '}
                {formatDateTime(event.endsAt)}
              </CardFact>
              <CardFact icon={<MapPin aria-hidden="true" />} label="Location">
                {event.location}
              </CardFact>
            </dl>
          </McCard>
        </li>
      ))}
    </ul>
  )
}

interface CardFactProps {
  icon: ReactNode
  /** Read by screen readers; sighted users get the icon. */
  label: string
  children: ReactNode
}

function CardFact({ icon, label, children }: CardFactProps) {
  return (
    <div className="flex items-start gap-2">
      <dt className="flex shrink-0 items-center pt-0.5 [&>svg]:size-4">
        {icon}
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}
