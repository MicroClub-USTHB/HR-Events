import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { TeamDto } from '@hr-event/contracts'
import type { CreateTeamInput, UpdateTeamInput } from '../types'
import {
  toCreateTeamDto,
  toTeam,
  toTeamComment,
  toUpdateTeamDto,
} from './mappers'
import { teamCommentListOptions, teamListOptions } from './queries'
import { teamsService } from './service'

// The API answers with the team after the change. It goes into the event's list at once, so the list is
// already right when the caller shows its toast or moves focus; the list is then read again in the
// background (not awaited) in case someone else changed it meanwhile.
function storeTeam(
  queryClient: QueryClient,
  dto: TeamDto,
  update: (teams: TeamDto[]) => TeamDto[],
) {
  const { queryKey } = teamListOptions(dto.eventId)
  queryClient.setQueryData(queryKey, (teams) => teams && update(teams))
  void queryClient.invalidateQueries({ queryKey })
}

export function useCreateTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateTeamInput) => {
      const dto = await teamsService.create(toCreateTeamDto(input))
      storeTeam(queryClient, dto, (teams) => [...teams, dto])
      return toTeam(dto)
    },
  })
}

export function useUpdateTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      changes,
    }: {
      id: string
      changes: UpdateTeamInput
    }) => {
      const dto = await teamsService.update(id, toUpdateTeamDto(changes))
      storeTeam(queryClient, dto, (teams) =>
        teams.map((team) => (team.id === dto.id ? dto : team)),
      )
      return toTeam(dto)
    },
  })
}

// The list holds active teams only (the API leaves archived ones out), so an archived team leaves it.
export function useArchiveTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const dto = await teamsService.archive(id)
      storeTeam(queryClient, dto, (teams) =>
        teams.filter((team) => team.id !== dto.id),
      )
      return toTeam(dto)
    },
  })
}

// The registration form lists the team from now on; it stays in this list either way.
export function useApproveTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const dto = await teamsService.approve(id)
      storeTeam(queryClient, dto, (teams) =>
        teams.map((team) => (team.id === dto.id ? dto : team)),
      )
      return toTeam(dto)
    },
  })
}

// The comment is added to the thread at once, then the thread is read again in the background.
export function useAddTeamComment(teamId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: string) => {
      const dto = await teamsService.createComment(teamId, body)
      queryClient.setQueryData(
        teamCommentListOptions(teamId).queryKey,
        (list) => (list ? [...list, dto] : list),
      )
      void queryClient.invalidateQueries({
        queryKey: teamCommentListOptions(teamId).queryKey,
      })
      return toTeamComment(dto)
    },
  })
}

export function useDeleteTeamComment(teamId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await teamsService.deleteComment(id)
      queryClient.setQueryData(
        teamCommentListOptions(teamId).queryKey,
        (list) => list?.filter((comment) => comment.id !== id),
      )
      void queryClient.invalidateQueries({
        queryKey: teamCommentListOptions(teamId).queryKey,
      })
    },
  })
}

// A note on any team, for a decision that spans several teams. The thread of that team is read again.
export function useAddTeamNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ teamId, body }: { teamId: string; body: string }) => {
      const dto = await teamsService.createComment(teamId, body)
      void queryClient.invalidateQueries({
        queryKey: teamCommentListOptions(teamId).queryKey,
      })
      return toTeamComment(dto)
    },
  })
}
