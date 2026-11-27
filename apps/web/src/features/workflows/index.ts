// Public API of the workflows feature. api/service.ts and api/mappers.ts stay internal.
// The person-type names come from the route (route-level composition), never by importing that feature;
// other features (forms, people filters) get Workflow[] from their route through useWorkflows.
export * from './components'
export { workflowsKeys } from './api/keys'
export {
  defaultWorkflowListOptions,
  stageHistoryOptions,
  useDefaultWorkflows,
  useStageHistory,
  useWorkflows,
  workflowListOptions,
} from './api/queries'
export { useSeedEventWorkflows } from './api/mutations'
export { STAGE_KINDS } from './types'
export type {
  StageKind,
  StageTransition,
  Workflow,
  WorkflowPersonType,
  WorkflowStage,
} from './types'
