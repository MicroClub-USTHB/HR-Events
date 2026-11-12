import { queryOptions, useQuery } from '@tanstack/react-query'
import { workflowsKeys } from './keys'
import { toStageTransition, toWorkflow } from './mappers'
import { workflowsService } from './service'

// The cache holds the wire data; select maps it for each reader. Every change made here refreshes the lists,
// and workflows are edited rarely, so a list stays fresh for a while.
const listOptions = (eventId: string | null) =>
  queryOptions({
    queryKey: workflowsKeys.list(eventId),
    queryFn: () => workflowsService.list(eventId),
    staleTime: 60 * 1000,
    select: (workflows) => workflows.map(toWorkflow),
  })

/** The workflows of one event (several per event, one person type each). */
export const workflowListOptions = (eventId: string) => listOptions(eventId)
export const useWorkflows = (eventId: string) =>
  useQuery(workflowListOptions(eventId))

/** The default workflows (Settings): at most one per person type. */
export const defaultWorkflowListOptions = () => listOptions(null)
export const useDefaultWorkflows = () => useQuery(defaultWorkflowListOptions())

/** The stage moves of one event person, oldest first as the API returns them. */
export const stageHistoryOptions = (eventPersonId: string) =>
  queryOptions({
    queryKey: workflowsKeys.history(eventPersonId),
    queryFn: () => workflowsService.history(eventPersonId),
    select: (transitions) => transitions.map(toStageTransition),
  })
export const useStageHistory = (eventPersonId: string) =>
  useQuery(stageHistoryOptions(eventPersonId))

/** How many event persons sit at a stage; only asked while the stage can be deleted. */
export const stageOccupancyOptions = (eventId: string, stageId: string) =>
  queryOptions({
    queryKey: workflowsKeys.occupancy(eventId, stageId),
    queryFn: () => workflowsService.countStagePeople(eventId, stageId),
    staleTime: 30 * 1000,
  })
export const useStageOccupancy = (
  eventId: string | null,
  stageId: string,
  enabled: boolean,
) =>
  useQuery({
    ...stageOccupancyOptions(eventId ?? '', stageId),
    // A default workflow (no event) never holds people.
    enabled: enabled && eventId !== null,
  })
