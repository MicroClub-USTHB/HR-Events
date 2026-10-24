import { queryOptions, useQuery } from '@tanstack/react-query'
import type { EventFilters } from '../types'
import { eventKeys } from './keys'
import { toHrEvent } from './mappers'
import { eventsService } from './service'

export const eventListOptions = (filters: EventFilters) =>
  queryOptions({
    queryKey: eventKeys.list(filters),
    queryFn: () => eventsService.list(filters),
    select: (page) => ({ ...page, data: page.data.map(toHrEvent) }),
  })

export const eventDetailOptions = (id: string) =>
  queryOptions({
    queryKey: eventKeys.detail(id),
    queryFn: () => eventsService.get(id),
    select: toHrEvent,
  })

export const useEvents = (filters: EventFilters) =>
  useQuery(eventListOptions(filters))
export const useEvent = (id: string) => useQuery(eventDetailOptions(id))
