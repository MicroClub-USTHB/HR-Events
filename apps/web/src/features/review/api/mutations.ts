import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  ReviewAddDirectlyRequestDto,
  ReviewDecideBulkRequestDto,
  ReviewDecideRequestDto,
} from '@hr-event/contracts'
import { reviewKeys } from './keys'
import { reviewService } from './service'

export function useDecideMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewDecideRequestDto) => reviewService.decide(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reviewKeys.queues(),
      })
      void queryClient.invalidateQueries({
        queryKey: reviewKeys.history(eventId),
      })
      void queryClient.invalidateQueries({
        queryKey: ['people'],
      })
    },
  })
}

export function useDecideBulkMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewDecideBulkRequestDto) =>
      reviewService.decideBulk(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reviewKeys.queues(),
      })
      void queryClient.invalidateQueries({
        queryKey: reviewKeys.history(eventId),
      })
      void queryClient.invalidateQueries({
        queryKey: ['people'],
      })
    },
  })
}

export function useAddDirectlyMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewAddDirectlyRequestDto) =>
      reviewService.addDirectly(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reviewKeys.queues(),
      })
      void queryClient.invalidateQueries({
        queryKey: reviewKeys.history(eventId),
      })
      void queryClient.invalidateQueries({
        queryKey: ['people'],
      })
    },
  })
}
