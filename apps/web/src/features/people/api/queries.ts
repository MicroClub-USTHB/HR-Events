import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import type { EventPersonDto } from '@hr-event/contracts'
import type { PaginatedResponse } from '@/shared/types'
import type { PeopleFilters } from '../types'
import { peopleKeys } from './keys'
import { toEventPerson, toPeopleListParams, toPersonMismatch } from './mappers'
import { peopleService } from './service'

// The cache holds the wire data; select maps it for each reader. Mutations write wire data too.
export const peopleListOptions = (eventId: string, filters: PeopleFilters) => {
  // The same cleaned params name the cache entry and build the request, so the two never disagree.
  const params = toPeopleListParams(eventId, filters)
  return queryOptions({
    queryKey: peopleKeys.list(params),
    queryFn: () => peopleService.list(params),
    select: (page) => ({ ...page, data: page.data.map(toEventPerson) }),
    // The table keeps the previous page on screen while the next one loads, but only within one
    // event: moving to another event never shows the first event's people.
    placeholderData: (previous, previousQuery) => {
      const [, , previousParams] = previousQuery?.queryKey ?? []
      return previousParams?.eventId === eventId ? previous : undefined
    },
  })
}

export const eventPersonOptions = (eventPersonId: string) =>
  queryOptions({
    queryKey: peopleKeys.detail(eventPersonId),
    queryFn: () => peopleService.get(eventPersonId),
    select: toEventPerson,
  })

export const usePeople = (eventId: string, filters: PeopleFilters) =>
  useQuery(peopleListOptions(eventId, filters))

// The row the drawer was opened from is usually in a cached list already: it is shown at once
// while the event person is read again.
export function useEventPerson(eventPersonId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    ...eventPersonOptions(eventPersonId),
    placeholderData: () => {
      const lists = queryClient.getQueriesData<
        PaginatedResponse<EventPersonDto>
      >({ queryKey: peopleKeys.lists() })
      for (const [, page] of lists) {
        const row = page?.data.find(
          (person) => person.eventPersonId === eventPersonId,
        )
        if (row) {
          return row
        }
      }
      return undefined
    },
  })
}

// A few at a time: each one shows two people side by side.
export const MISMATCH_PAGE_SIZE = 10

// The unresolved identity mismatches of an event: found in it, or either person is in it.
export const mismatchListOptions = (eventId: string, page: number) =>
  queryOptions({
    queryKey: peopleKeys.mismatchList(eventId, page),
    queryFn: () =>
      peopleService.listMismatches({
        eventId,
        page,
        pageSize: MISMATCH_PAGE_SIZE,
      }),
    select: (result) => ({
      ...result,
      data: result.data.map(toPersonMismatch),
    }),
  })

export const useMismatches = (eventId: string, page: number) =>
  useQuery(mismatchListOptions(eventId, page))

// The headcount of an event's people, for its overview. It sits under peopleKeys.all, so any change to the
// people of an event (a decision, a stage move) refreshes it with the lists.
export const peopleSummaryOptions = (eventId: string) =>
  queryOptions({
    queryKey: peopleKeys.summary(eventId),
    queryFn: () => peopleService.summary(eventId),
  })

export const usePeopleSummary = (eventId: string) =>
  useQuery(peopleSummaryOptions(eventId))

// All the people of an event at once, to see how far each team's review is. Under peopleKeys.all, so every decision
// or move refreshes it. Mapped by the reader (progressByTeam), not here.
export const everyoneOptions = (eventId: string) =>
  queryOptions({
    queryKey: peopleKeys.everyone(eventId),
    queryFn: () => peopleService.listEveryone(eventId),
    select: (people) => people.map(toEventPerson),
  })

export const useEveryone = (eventId: string) =>
  useQuery(everyoneOptions(eventId))
