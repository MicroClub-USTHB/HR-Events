import { queryOptions, useQuery } from '@tanstack/react-query'
import { teamsKeys } from './keys'
import { toTeam } from './mappers'
import { teamsService } from './service'

// The cache holds the wire data; select maps it for each reader.
export const teamListOptions = (eventId: string) =>
  queryOptions({
    queryKey: teamsKeys.list(eventId),
    queryFn: () => teamsService.list(eventId),
    select: (teams) => teams.map(toTeam),
  })

export const useTeams = (eventId: string) => useQuery(teamListOptions(eventId))
