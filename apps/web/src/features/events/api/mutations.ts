import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { EventDto } from '@hr-event/contracts'
import type { CreateEventInput, UpdateEventInput } from '../types'
import { eventKeys } from './keys'
import { toCreateEventDto, toHrEvent, toUpdateEventDto } from './mappers'
import { eventDetailOptions } from './queries'
import { eventsService } from './service'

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
