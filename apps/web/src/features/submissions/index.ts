// Public API of the submissions feature (scopes S8 and S9). api/service.ts and api/mappers.ts stay internal.
// The form's fields, teams and stages come from the route (route-level composition), never from another feature.
export * from './components'
export { submissionKeys } from './api/keys'
export {
  submissionDetailOptions,
  submissionListOptions,
  submissionStatusOptions,
  useSubmissionDetail,
  useSubmissionStatus,
  useSubmissions,
} from './api/queries'
export type {
  SubmissionActionError,
  SubmissionAnswer,
  SubmissionColumn,
  SubmissionDetail,
  SubmissionError,
  SubmissionEventPerson,
  SubmissionFilters,
  SubmissionHistoryItem,
  SubmissionListItem,
  SubmissionOption,
  SubmissionPerson,
  SubmissionPullResult,
  SubmissionStatus,
} from './types'
