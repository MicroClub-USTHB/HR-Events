import { queryOptions, useQuery } from '@tanstack/react-query'
import type { AttendanceFilters } from '../types'
import { checkinKeys } from './keys'
import { toAttendance } from './mappers'
import { checkinService } from './service'

// The cache holds the wire page; select maps it for each reader.
export const attendanceListOptions = (
  eventId: string,
  filters: AttendanceFilters,
) =>
  queryOptions({
    queryKey: checkinKeys.list(eventId, filters),
    queryFn: () =>
      checkinService.list({
        eventId,
        page: filters.page,
        pageSize: filters.pageSize,
      }),
    select: (page) => ({ ...page, data: page.data.map(toAttendance) }),
    // The previous page stays on screen while the next one loads, but never across events.
    placeholderData: (previous, previousQuery) => {
      const [, , previousEventId] = previousQuery?.queryKey ?? []
      return previousEventId === eventId ? previous : undefined
    },
  })

export const useAttendance = (eventId: string, filters: AttendanceFilters) =>
  useQuery(attendanceListOptions(eventId, filters))
