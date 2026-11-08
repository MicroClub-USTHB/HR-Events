import type { PeopleListParams } from '../types'

// A list is keyed by its event and every filter; a detail by the event person's id.
export const peopleKeys = {
  all: ['people'] as const,
  lists: () => [...peopleKeys.all, 'list'] as const,
  list: (params: PeopleListParams) => [...peopleKeys.lists(), params] as const,
  details: () => [...peopleKeys.all, 'detail'] as const,
  detail: (id: string) => [...peopleKeys.details(), id] as const,
  mismatches: () => [...peopleKeys.all, 'mismatches'] as const,
  mismatchList: (eventId: string, page: number) =>
    [...peopleKeys.mismatches(), eventId, page] as const,
}
