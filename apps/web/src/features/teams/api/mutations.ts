import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { TeamDto } from '@hr-event/contracts'
import type { CreateTeamInput, UpdateTeamInput } from '../types'
import { toCreateTeamDto, toTeam, toUpdateTeamDto } from './mappers'
import { teamListOptions } from './queries'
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
