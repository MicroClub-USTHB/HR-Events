import { queryOptions, useQuery } from '@tanstack/react-query'
import { submissionKeys } from './keys'
import { toSubmissionStatus } from './mappers'
import { submissionsService } from './service'

// The queue drains in the background and a pull runs on MCID's side; a manual refresh with its own error is
// offered instead of polling.
export const submissionStatusOptions = (formId: string) =>
  queryOptions({
    queryKey: submissionKeys.status(formId),
    queryFn: () => submissionsService.status(formId),
    select: toSubmissionStatus,
    staleTime: 30 * 1000,
    // Deliberately manual: this small panel is not worth silent retries, and a revoked permission (403) never
    // succeeds on retry. Errors keep the last status and offer the Refresh button.
    retry: false,
  })

export const useSubmissionStatus = (formId: string, enabled = true) =>
  useQuery({ ...submissionStatusOptions(formId), enabled })
