import type { ReviewHistoryFilters, ReviewQueueFilters } from '../types'

// A queue and a history are keyed by their event and every filter; answers by the submission.
export const reviewKeys = {
  all: ['reviews'] as const,
  queues: () => [...reviewKeys.all, 'queue'] as const,
  queue: (eventId: string, filters: ReviewQueueFilters) =>
    [...reviewKeys.queues(), eventId, filters] as const,
  histories: () => [...reviewKeys.all, 'history'] as const,
  // Every history page of one event: what a decision invalidates.
  eventHistories: (eventId: string) =>
    [...reviewKeys.histories(), eventId] as const,
  history: (eventId: string, filters: ReviewHistoryFilters) =>
    [...reviewKeys.eventHistories(eventId), filters] as const,
  submissions: () => [...reviewKeys.all, 'submission'] as const,
  submission: (submissionId: string) =>
    [...reviewKeys.submissions(), submissionId] as const,
}
