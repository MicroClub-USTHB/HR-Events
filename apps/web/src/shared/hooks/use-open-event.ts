import { useLocation, useParams, useSearch } from '@tanstack/react-router'

export interface OpenEvent {
  /** The event the page belongs to, if any. */
  eventId?: string
  /** The event section on screen: an event page tab, or `checkin`. */
  section?: string
}

/**
 * The event the member is working in, read from the URL: the event page (`/dashboard/events/$eventId?tab=`),
 * a form of that event, or the check-in page (`?eventId=`). The sidebar and the breadcrumb follow it.
 */
export function useOpenEvent(): OpenEvent {
  const { pathname } = useLocation()
  const params = useParams({ strict: false })
  const search = useSearch({ strict: false })

  if (pathname.startsWith('/dashboard/check-in')) {
    return { eventId: search.eventId, section: 'checkin' }
  }
  if (params.eventId && pathname.startsWith('/dashboard/events/')) {
    const inForm = pathname.includes('/forms/')
    return {
      eventId: params.eventId,
      section: inForm ? 'forms' : (search.tab ?? 'overview'),
    }
  }
  return {}
}
