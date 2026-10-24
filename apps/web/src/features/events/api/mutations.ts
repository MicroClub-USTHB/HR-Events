import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateEventInput } from '../types'
import { eventKeys } from './keys'
import { toCreateEventDto, toHrEvent } from './mappers'
import { eventsService } from './service'

export function useCreateEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateEventInput) =>
      eventsService.create(toCreateEventDto(input)).then(toHrEvent),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
  })
}
