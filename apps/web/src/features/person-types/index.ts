// Public API of the person-types feature. api/service.ts and api/mappers.ts stay internal.
// A screen of another feature that needs the list gets it from its route (route-level composition),
// never by importing this feature.
export * from './components'
export { personTypesKeys } from './api/keys'
export { personTypeListOptions, usePersonTypes } from './api/queries'
export {
  useCreatePersonType,
  useRenamePersonType,
  useArchivePersonType,
} from './api/mutations'
export type { PersonType } from './types'
