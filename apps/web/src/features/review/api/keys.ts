import type { ReviewHistoryFilters, ReviewQueueFilters } from '../types'

export const reviewKeys = {
  all: ['reviews'] as const,
  queues: () => [...reviewKeys.all, 'queue'] as const,
  queue: (eventId: string, filters: Partial<ReviewQueueFilters>) =>
    [...reviewKeys.queues(), eventId, filters] as const,
  histories: () => [...reviewKeys.all, 'history'] as const,
  history: (eventId: string, filters?: Partial<ReviewHistoryFilters>) =>
    [...reviewKeys.histories(), eventId, filters] as const,
  submissions: () => [...reviewKeys.all, 'submission'] as const,
  submission: (submissionId: string) =>
    [...reviewKeys.submissions(), submissionId] as const,
}
