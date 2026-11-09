// Public API of the people feature. api/service.ts and api/mappers.ts stay internal.
// The team and person-type lists come from the route (route-level composition), never by importing those features.
export * from './components'
export { peopleKeys } from './api/keys'
export {
  eventPersonOptions,
  peopleListOptions,
  useEventPerson,
  usePeople,
} from './api/queries'
export { useAssignTeam, useUpdatePerson } from './api/mutations'
export type {
  EventPerson,
  PeopleFilters,
  PeopleOption,
  UpdatePersonInput,
} from './types'
