// Public API of the events feature. api/service.ts and api/mappers.ts stay internal.
export * from './components'
export { eventKeys } from './api/keys'
export {
  eventListOptions,
  eventDetailOptions,
  useEvents,
  useEvent,
} from './api/queries'
export {
  useCreateEvent,
  useUpdateEvent,
  useArchiveEvent,
} from './api/mutations'
export { EVENT_TABS, EVENTS_VIEWS } from './types'
export type {
  EventTab,
  EventTabPanel,
  EventTabPanels,
  HrEvent,
  CreateEventInput,
  UpdateEventInput,
  EventFilters,
  EventsView,
} from './types'
