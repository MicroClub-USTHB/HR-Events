import { Fragment } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useOpenEvent } from '@/shared/hooks/use-open-event'
import { sectionLabel } from '@/shared/lib/dashboard-nav'
import { eventDetailOptions } from '../api/queries'

interface Crumb {
  label: string
  link?: 'events' | 'event' | 'forms'
}

/** Where the member is, in the top bar: "Events › DevFest 2026 › People". The last item is the current page. */
export function EventBreadcrumb() {
  const { pathname } = useLocation()
  const { eventId, section } = useOpenEvent()
  const event = useQuery({
    ...eventDetailOptions(eventId ?? ''),
    enabled: Boolean(eventId),
  })
  const name = event.data?.name ?? 'Event'

  let crumbs: Crumb[]
  if (pathname.startsWith('/dashboard/settings')) {
    crumbs = [{ label: 'Settings' }]
  } else if (pathname.startsWith('/dashboard/check-in')) {
    crumbs = eventId
      ? [
          { label: 'Events', link: 'events' },
          { label: name, link: 'event' },
          { label: 'Check-in' },
        ]
      : [{ label: 'Check-in' }]
  } else if (eventId && pathname.includes('/forms/')) {
    // A form of the event: "Forms" leads back to the event's form list.
    crumbs = [
      { label: 'Events', link: 'events' },
      { label: name, link: 'event' },
      { label: 'Forms', link: 'forms' },
      { label: 'Form' },
    ]
  } else if (eventId) {
    const label = sectionLabel(section)
    crumbs =
      section === 'overview' || !label
        ? [{ label: 'Events', link: 'events' }, { label: name }]
        : [
            { label: 'Events', link: 'events' },
            { label: name, link: 'event' },
            { label },
          ]
  } else {
    crumbs = [{ label: 'Events' }]
  }

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="paragraph-sm flex min-w-0 items-center gap-1.5 text-muted-foreground">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1
          return (
            <Fragment key={`${crumb.link ?? 'page'}-${crumb.label}`}>
              {index > 0 && (
                <li aria-hidden="true" className="shrink-0">
                  <ChevronRight className="size-3.5" />
                </li>
              )}
              <li className={last ? 'min-w-0 truncate' : 'shrink-0'}>
                {last ? (
                  <span
                    aria-current="page"
                    className="font-medium text-foreground"
                  >
                    {crumb.label}
                  </span>
                ) : crumb.link === 'forms' && eventId ? (
                  <Link
                    to="/dashboard/events/$eventId"
                    params={{ eventId }}
                    search={{ tab: 'forms' }}
                    className="rounded-sm hover:text-foreground"
                  >
                    {crumb.label}
                  </Link>
                ) : crumb.link === 'event' && eventId ? (
                  <Link
                    to="/dashboard/events/$eventId"
                    params={{ eventId }}
                    className="rounded-sm hover:text-foreground"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <Link
                    to="/dashboard/events"
                    className="rounded-sm hover:text-foreground"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
