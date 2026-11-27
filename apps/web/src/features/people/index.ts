// Public API of the people feature. api/service.ts and api/mappers.ts stay internal.
// The team and person-type lists come from the route (route-level composition), never by importing those features.
export * from './components'
export { peopleKeys } from './api/keys'
export {
  eventPersonOptions,
  everyoneOptions,
  peopleListOptions,
  peopleSummaryOptions,
  useEventPerson,
  useEveryone,
  usePeople,
  usePeopleSummary,
} from './api/queries'
export { useAssignTeam, useUpdatePerson } from './api/mutations'
export { progressByTeam } from './lib/team-stats'
export type { TeamProgress } from './lib/team-stats'
export type {
  EventPerson,
  PeopleFilters,
  PeopleOption,
  SummaryWorkflow,
  UpdatePersonInput,
} from './types'
