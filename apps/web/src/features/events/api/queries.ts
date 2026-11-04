import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import type { EventFilters } from '../types'
import { eventKeys, phaseKeys } from './keys'
import { toEventListFilters, toEventPhase, toHrEvent } from './mappers'
import { eventPhasesService, eventsService } from './service'

// The cache holds the wire data; select maps it for each reader. Mutations that write the cache write wire data too.
export const eventListOptions = (filters: EventFilters) => {
  // The same cleaned filters name the cache entry and build the request, so the two never disagree.
  const params = toEventListFilters(filters)
  return queryOptions({
    queryKey: eventKeys.list(params),
    queryFn: () => eventsService.list(params),
    select: (page) => ({ ...page, data: page.data.map(toHrEvent) }),
    // The table keeps the previous page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}

export const eventDetailOptions = (id: string) =>
  queryOptions({
    queryKey: eventKeys.detail(id),
    queryFn: () => eventsService.get(id),
    select: toHrEvent,
  })

export const phaseListOptions = () =>
  queryOptions({
    queryKey: phaseKeys.list(),
    queryFn: () => eventPhasesService.list(),
    select: (phases) => phases.map(toEventPhase),
    // Phases rarely change and every phase mutation refreshes the list, so screens reuse it for 5 minutes.
    staleTime: 5 * 60 * 1000,
  })

export const useEvents = (filters: EventFilters) =>
  useQuery(eventListOptions(filters))
export const useEvent = (id: string) => useQuery(eventDetailOptions(id))
export const usePhases = () => useQuery(phaseListOptions())
