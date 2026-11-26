import { useMutation, useQueryClient } from '@tanstack/react-query'
import { checkinKeys } from './keys'
import { toReissuedCode, toScanOutcome } from './mappers'
import { checkinService } from './service'

interface ScanVariables {
  token: string
  /** Aborts a stalled request so the same scan can be sent again. */
  signal?: AbortSignal
}

// A scan is safe to send twice: a repeat answers `already_checked_in` and never records a second arrival.
export function useScanToken(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ token, signal }: ScanVariables) =>
      checkinService.scan({ token, eventId }, signal).then(toScanOutcome),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: checkinKeys.eventLists(eventId),
      }),
  })
}

// The old code stops working at once; the arrival, if any, is kept.
export function useReissueCode(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (eventPersonId: string) =>
      checkinService.reissue(eventPersonId).then(toReissuedCode),
    // The person's details show the code too: drop the old one there.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: checkinKeys.eventLists(eventId),
        }),
        queryClient.invalidateQueries({ queryKey: checkinKeys.codes() }),
      ]),
  })
}
