// The person-type list is club-wide and read whole (the service reads every page), so it has a single key.
export const personTypesKeys = {
  all: ['person-types'] as const,
  list: () => [...personTypesKeys.all, 'list'] as const,
}
