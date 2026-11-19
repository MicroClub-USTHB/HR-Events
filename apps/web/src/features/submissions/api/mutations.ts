import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { submissionKeys } from './keys'
import { toPullResult } from './mappers'
import { submissionsService } from './service'

// A pull changes the queue, the cursor and the last error, so the card reads the status again whatever the
// outcome: a failure records its reason on the API too. New submissions also change the responses list and
// which submission is current, so the lists and the details are read again.
const invalidateStatus = (queryClient: QueryClient, formId: string) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: submissionKeys.status(formId) }),
    queryClient.invalidateQueries({ queryKey: submissionKeys.lists() }),
    queryClient.invalidateQueries({ queryKey: submissionKeys.details() }),
  ])

export function usePullSubmissions(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => toPullResult(await submissionsService.pull(formId)),
    onSettled: () => invalidateStatus(queryClient, formId),
  })
}

// The interim bridge: an MCID admin CSV export goes through the same ingestion as a pull.
export function useImportSubmissionsCsv(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) =>
      toPullResult(await submissionsService.importCsv(formId, file)),
    onSettled: () => invalidateStatus(queryClient, formId),
  })
}
