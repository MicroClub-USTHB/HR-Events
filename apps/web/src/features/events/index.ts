// Public API of the events feature. api/service.ts and api/mappers.ts stay internal.
export * from './components'
export { eventKeys, phaseKeys } from './api/keys'
export {
  eventListOptions,
  eventDetailOptions,
  phaseListOptions,
  useEvents,
  useEvent,
  usePhases,
} from './api/queries'
export {
  useCreateEvent,
  useUpdateEvent,
  useArchiveEvent,
  useCreatePhase,
  useRenamePhase,
  useDeletePhase,
  useReorderPhases,
} from './api/mutations'
export type {
  HrEvent,
  CreateEventInput,
  UpdateEventInput,
  EventFilters,
  EventPhase,
} from './types'
