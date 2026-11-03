import type { EventFilters } from '../types'

export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (filters: EventFilters) => [...eventKeys.lists(), filters] as const,
  details: () => [...eventKeys.all, 'detail'] as const,
  detail: (id: string) => [...eventKeys.details(), id] as const,
}

// Own root: refreshing event lists never touches the phase list, and the reverse.
// The phase list is one unpaginated list (max 100), so it has a single key.
export const phaseKeys = {
  all: ['event-phases'] as const,
  list: () => [...phaseKeys.all, 'list'] as const,
}
