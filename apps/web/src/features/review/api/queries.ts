import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { reviewKeys } from './keys'
import {
  toReviewDecision,
  toReviewQueueItem,
  toSubmissionAnswer,
} from './mappers'
import { reviewService } from './service'
import type { ReviewHistoryFilters, ReviewQueueFilters } from '../types'

export const reviewQueueOptions = (
  eventId: string,
  filters: ReviewQueueFilters,
) =>
  queryOptions({
    queryKey: reviewKeys.queue(eventId, filters),
    queryFn: () => reviewService.queue(eventId, filters),
    placeholderData: keepPreviousData,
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
    placeholderData: keepPreviousData,
    select: (page) => ({
      ...page,
      data: page.data.map(toReviewDecision),
    }),
  })

export const useReviewHistory = (
  eventId: string,
  filters: ReviewHistoryFilters,
) => useQuery(reviewHistoryOptions(eventId, filters))

export const submissionAnswersOptions = (submissionId: string) =>
  queryOptions({
    queryKey: reviewKeys.submission(submissionId),
    queryFn: () => reviewService.submission(submissionId),
    select: (dto) => dto.answers.map(toSubmissionAnswer),
  })

export const useSubmissionAnswers = (submissionId: string) =>
  useQuery(submissionAnswersOptions(submissionId))
