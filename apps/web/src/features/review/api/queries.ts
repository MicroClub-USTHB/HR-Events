import { queryOptions, useQuery } from '@tanstack/react-query'
import { reviewKeys } from './keys'
import { toReviewDecision, toReviewQueueItem } from './mappers'
import { reviewService } from './service'
import type { ReviewHistoryFilters, ReviewQueueFilters } from '../types'

export const reviewQueueOptions = (
  eventId: string,
  filters: ReviewQueueFilters,
) =>
  queryOptions({
    queryKey: reviewKeys.queue(eventId, filters),
    queryFn: () => reviewService.queue(eventId, filters),
    select: (page) => ({
      ...page,
      data: page.data.map(toReviewQueueItem),
    }),
  })

export const useReviewQueue = (eventId: string, filters: ReviewQueueFilters) =>
  useQuery(reviewQueueOptions(eventId, filters))

export const reviewHistoryOptions = (
  eventId: string,
  filters: ReviewHistoryFilters,
) =>
  queryOptions({
    queryKey: reviewKeys.history(eventId, filters),
    queryFn: () => reviewService.history(eventId, filters),
    select: (page) => ({
      ...page,
      data: page.data.map(toReviewDecision),
    }),
  })

export const useReviewHistory = (
  eventId: string,
  filters: ReviewHistoryFilters,
) => useQuery(reviewHistoryOptions(eventId, filters))

export const submissionAnswersOptions = (submissionId: string | null) =>
  queryOptions({
    queryKey: submissionId
      ? reviewKeys.submission(submissionId)
      : (['submissions', 'none'] as const),
    queryFn: () =>
      submissionId ? reviewService.submission(submissionId) : null,
    enabled: Boolean(submissionId),
  })

export const useSubmissionAnswers = (submissionId: string | null) =>
  useQuery(submissionAnswersOptions(submissionId))
