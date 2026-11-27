import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type {
  ReviewAddDirectlyRequestDto,
  ReviewDecideBulkRequestDto,
  ReviewDecideRequestDto,
  ReviewReopenRequestDto,
} from '@hr-event/contracts'
import { reviewKeys } from './keys'
import { reviewService } from './service'

// A decision moves people out of a queue and adds to the event's history. Other features' caches
// (people, stage occupancy) are refreshed by the route through ReviewPanel's onPeopleChanged.
function invalidateReviews(queryClient: QueryClient, eventId: string) {
  void queryClient.invalidateQueries({ queryKey: reviewKeys.queues() })
  void queryClient.invalidateQueries({
    queryKey: reviewKeys.eventHistories(eventId),
  })
}

export function useDecideMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewDecideRequestDto) => reviewService.decide(input),
    onSuccess: () => invalidateReviews(queryClient, eventId),
  })
}

export function useDecideBulkMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewDecideBulkRequestDto) =>
      reviewService.decideBulk(input),
    onSuccess: () => invalidateReviews(queryClient, eventId),
  })
}

export function useAddDirectlyMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewAddDirectlyRequestDto) =>
      reviewService.addDirectly(input),
    onSuccess: () => invalidateReviews(queryClient, eventId),
  })
}

// Sending people back to review changes the queues and the history like a decision does.
export function useReopenMutation(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReviewReopenRequestDto) => reviewService.reopen(input),
    onSuccess: () => invalidateReviews(queryClient, eventId),
  })
}
