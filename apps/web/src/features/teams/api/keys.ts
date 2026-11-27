// The teams of one event are one list (the API pages it, the service reads every page), keyed by event.
export const teamsKeys = {
  all: ['teams'] as const,
  lists: () => [...teamsKeys.all, 'list'] as const,
  list: (eventId: string) => [...teamsKeys.lists(), eventId] as const,
  // The comments of one team: their own root, so a new comment never refreshes the teams list.
  comments: (teamId: string) => [...teamsKeys.all, 'comments', teamId] as const,
}
