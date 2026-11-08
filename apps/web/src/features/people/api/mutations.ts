import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { EventPersonDto } from '@hr-event/contracts'
import type { UpdatePersonInput } from '../types'
import { peopleKeys } from './keys'
import { toEventPerson, toUpdatePersonDto } from './mappers'
import { peopleService } from './service'

// The API answers with the event person after the change: it becomes the detail at once, so the drawer is
// right when the caller shows its toast. The lists are read again in the background (not awaited): a
// person is global, so the change can show in other events' lists too, and a filter may now leave them out.
function storeEventPerson(queryClient: QueryClient, dto: EventPersonDto) {
  queryClient.setQueryData(peopleKeys.detail(dto.eventPersonId), dto)
  void queryClient.invalidateQueries({ queryKey: peopleKeys.lists() })
}

export function useUpdatePerson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      changes,
    }: {
      id: string
      changes: UpdatePersonInput
    }) => {
      const dto = await peopleService.update(id, toUpdatePersonDto(changes))
      storeEventPerson(queryClient, dto)
      // A mismatch shows both persons' email and Discord ID, which this edit may have just corrected.
      void queryClient.invalidateQueries({ queryKey: peopleKeys.mismatches() })
      // The person is global: their detail cached for other events is outdated too. It is dropped,
      // so opening it there reads the new values instead of showing the old ones first.
      queryClient.removeQueries({
        queryKey: peopleKeys.details(),
        predicate: ({ queryKey }) => {
          const cached = queryClient.getQueryData<EventPersonDto>(queryKey)
          return (
            cached?.personId === dto.personId &&
            cached.eventPersonId !== dto.eventPersonId
          )
        },
      })
      return toEventPerson(dto)
    },
  })
}

// `teamId: null` takes the event person out of their team.
export function useAssignTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      teamId,
    }: {
      id: string
      teamId: string | null
    }) => {
      const dto = await peopleService.assignTeam(id, { teamId })
      storeEventPerson(queryClient, dto)
      return toEventPerson(dto)
    },
  })
}

// Resolving or dismissing (`dismiss: true`, different people) clears the flag of both persons, in every
// event they are in: every people query is read again.
export function useResolveMismatch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dismiss }: { id: string; dismiss: boolean }) =>
      peopleService.resolveMismatch(id, dismiss),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: peopleKeys.all }),
  })
}
