// A list is keyed by its event (null: the default workflows); the history by the event person.
export const workflowsKeys = {
  all: ['workflows'] as const,
  lists: () => [...workflowsKeys.all, 'list'] as const,
  list: (eventId: string | null) =>
    [...workflowsKeys.lists(), { eventId }] as const,
  histories: () => [...workflowsKeys.all, 'history'] as const,
  history: (eventPersonId: string) =>
    [...workflowsKeys.histories(), eventPersonId] as const,
  occupancies: () => [...workflowsKeys.all, 'occupancy'] as const,
  occupancy: (eventId: string, stageId: string) =>
    [...workflowsKeys.occupancies(), eventId, stageId] as const,
}
