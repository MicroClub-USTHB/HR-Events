import { queryOptions, useQuery } from '@tanstack/react-query'
import { teamsKeys } from './keys'
import { toTeam, toTeamComment } from './mappers'
import { teamsService } from './service'

// The cache holds the wire data; select maps it for each reader.
export const teamListOptions = (eventId: string) =>
  queryOptions({
    queryKey: teamsKeys.list(eventId),
    queryFn: () => teamsService.list(eventId),
    select: (teams) => teams.map(toTeam),
  })

// The notes HR left on one team, oldest first. Read when its row is opened.
export const teamCommentListOptions = (teamId: string) =>
  queryOptions({
    queryKey: teamsKeys.comments(teamId),
    queryFn: () => teamsService.listComments(teamId),
    select: (comments) => comments.map(toTeamComment),
  })

export const useTeamComments = (teamId: string) =>
  useQuery(teamCommentListOptions(teamId))

export const useTeams = (eventId: string) => useQuery(teamListOptions(eventId))
