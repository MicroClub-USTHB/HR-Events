import type { AttendanceFilters } from '../types'

// The attendance list is keyed by its event and page; scans and reissues invalidate an event's lists.
export const checkinKeys = {
  all: ['checkin'] as const,
  lists: () => [...checkinKeys.all, 'list'] as const,
  eventLists: (eventId: string) => [...checkinKeys.lists(), eventId] as const,
  list: (eventId: string, filters: AttendanceFilters) =>
    [...checkinKeys.eventLists(eventId), filters] as const,
  // The active code of one event person; a reissue replaces it.
  codes: () => [...checkinKeys.all, 'code'] as const,
  code: (eventPersonId: string) =>
    [...checkinKeys.codes(), eventPersonId] as const,
}
