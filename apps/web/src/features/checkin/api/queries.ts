import { queryOptions, useQuery } from '@tanstack/react-query'
import { ApiError } from '@/shared/types'
import type { AttendanceFilters } from '../types'
import { checkinKeys } from './keys'
import { toAttendance, toCheckinCode } from './mappers'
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

export const checkinCodeOptions = (eventPersonId: string) =>
  queryOptions({
    queryKey: checkinKeys.code(eventPersonId),
    queryFn: () => checkinService.getCode(eventPersonId),
    select: toCheckinCode,
    // A 4xx (no code yet, no permission) will not change on retry: answer at once.
    retry: (failureCount, error) =>
      !(
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
      ) && failureCount < 3,
  })

/** `enabled` is false for members who may not see codes, so no request is sent. */
export const useCheckinCode = (eventPersonId: string, enabled: boolean) =>
  useQuery({ ...checkinCodeOptions(eventPersonId), enabled })
