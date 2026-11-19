import { queryOptions, useQuery } from '@tanstack/react-query'
import type { SubmissionFilters } from '../types'
import { submissionKeys } from './keys'
import {
  toSubmissionDetail,
  toSubmissionListItem,
  toSubmissionListParams,
  toSubmissionStatus,
} from './mappers'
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

// One page of a form's responses. The same cleaned params name the cache entry and build the request, so the
// two never disagree.
export const submissionListOptions = (
  formId: string,
  filters: SubmissionFilters,
) => {
  const params = toSubmissionListParams(formId, filters)
  return queryOptions({
    queryKey: submissionKeys.list(params),
    queryFn: () => submissionsService.list(params),
    select: (page) => ({ ...page, data: page.data.map(toSubmissionListItem) }),
    // The table keeps the previous page on screen while the next one loads, but only within one form:
    // moving to another form never shows the first form's answers.
    placeholderData: (previous, previousQuery) => {
      const [, , previousParams] = previousQuery?.queryKey ?? []
      return previousParams?.formId === formId ? previous : undefined
    },
  })
}

export const useSubmissions = (
  formId: string,
  filters: SubmissionFilters,
  enabled = true,
) => useQuery({ ...submissionListOptions(formId, filters), enabled })

// Every answer of one submission with the person's history. Answers never change once ingested; a pull or an
// import marks it stale, since a new submission changes the history and which one is current.
export const submissionDetailOptions = (id: string) =>
  queryOptions({
    queryKey: submissionKeys.detail(id),
    queryFn: () => submissionsService.get(id),
    select: toSubmissionDetail,
    staleTime: 60 * 1000,
  })

export const useSubmissionDetail = (id: string | undefined) =>
  useQuery({
    ...submissionDetailOptions(id ?? ''),
    enabled: id !== undefined,
  })
