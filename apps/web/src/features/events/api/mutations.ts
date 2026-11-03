import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { EventDto } from '@hr-event/contracts'
import type { CreateEventInput, UpdateEventInput } from '../types'
import { eventKeys, phaseKeys } from './keys'
import {
  toCreateEventDto,
  toEventPhase,
  toHrEvent,
  toUpdateEventDto,
} from './mappers'
import { eventDetailOptions, phaseListOptions } from './queries'
import { eventPhasesService, eventsService } from './service'

// The API answers with the event after the change: it becomes the detail entry, and every list is refreshed.
// The refresh is not awaited, so the mutation settles as soon as the API has answered.
function storeEvent(queryClient: QueryClient, dto: EventDto) {
  queryClient.setQueryData(eventDetailOptions(dto.id).queryKey, dto)
  void queryClient.invalidateQueries({ queryKey: eventKeys.lists() })
}

export function useCreateEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateEventInput) => {
      const dto = await eventsService.create(toCreateEventDto(input))
      // The new event opens on its detail page, which then needs no request.
      storeEvent(queryClient, dto)
      return toHrEvent(dto)
    },
  })
}

export function useUpdateEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      changes,
    }: {
      id: string
      changes: UpdateEventInput
    }) => {
      const dto = await eventsService.update(id, toUpdateEventDto(changes))
      storeEvent(queryClient, dto)
      return toHrEvent(dto)
    },
  })
}

export function useArchiveEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const dto = await eventsService.archive(id)
      storeEvent(queryClient, dto)
      return toHrEvent(dto)
    },
  })
}

const refreshPhases = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: phaseKeys.list() })

export function useCreatePhase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      eventPhasesService.create({ name }).then(toEventPhase),
    onSuccess: () => refreshPhases(queryClient),
  })
}

export function useRenamePhase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      eventPhasesService.rename(id, { name }).then(toEventPhase),
    onSuccess: () => refreshPhases(queryClient),
  })
}

// The API refuses (51005) while an event uses the phase, so no event list needs refreshing.
export function useDeletePhase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      eventPhasesService.delete(id).then(toEventPhase),
    onSuccess: () => refreshPhases(queryClient),
  })
}

// Optimistic: a dragged row must land at once. The new order is shown before the API answers,
// and the previous one comes back if it refuses. Takes every phase id in the new order.
const reorderKey = [...phaseKeys.all, 'reorder'] as const

export function useReorderPhases() {
  const queryClient = useQueryClient()
  const { queryKey } = phaseListOptions()
  return useMutation({
    mutationKey: reorderKey,
    // Quick moves queue instead of racing: the server applies them in order, so the last move wins.
    // onMutate still runs at once, so each row moves without waiting.
    scope: { id: reorderKey.join('.') },
    mutationFn: (ids: string[]) =>
      eventPhasesService
        .reorder({ phases: ids })
        .then((phases) => phases.map(toEventPhase)),
    onMutate: async (ids) => {
      // A list request still in flight would overwrite the new order when it lands.
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData(queryKey)
      if (previous) {
        const byId = new Map(previous.map((phase) => [phase.id, phase]))
        queryClient.setQueryData(
          queryKey,
          ids.flatMap((id, index) => {
            const phase = byId.get(id)
            return phase ? [{ ...phase, position: index + 1 }] : []
          }),
        )
      }
      return { previous }
    },
    onError: (_error, _ids, onMutateResult) => {
      if (onMutateResult?.previous) {
        queryClient.setQueryData(queryKey, onMutateResult.previous)
      }
    },
    // Success or not, the server's list is the truth, once the last queued move has settled
    // (this one still counts as pending here): an earlier refresh would undo the later moves on screen.
    onSettled: () =>
      queryClient.isMutating({ mutationKey: reorderKey }) === 1
        ? refreshPhases(queryClient)
        : undefined,
  })
}
