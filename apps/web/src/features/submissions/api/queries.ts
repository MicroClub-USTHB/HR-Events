import { queryOptions, useQuery } from '@tanstack/react-query'
import { submissionKeys } from './keys'
import { toOutboxStatus } from './mappers'
import { submissionsService } from './service'

// The queue drains in the background; a manual refresh with its own error is offered instead of polling.
export const outboxStatusOptions = (formId: string) =>
  queryOptions({
    queryKey: submissionKeys.status(formId),
    queryFn: () => submissionsService.status(formId),
    select: toOutboxStatus,
    staleTime: 30 * 1000,
    // Deliberately manual: this small panel is not worth silent retries, and a revoked permission (403) never
    // succeeds on retry. Errors keep the last count and offer <Refresh>.
    retry: false,
  })

export const useOutboxStatus = (formId: string, enabled = true) =>
  useQuery({ ...outboxStatusOptions(formId), enabled })
