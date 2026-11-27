import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  EventPersonDto,
  ReviewAddDirectlyRequestDto,
  ReviewBulkResultDto,
  ReviewDecideBulkRequestDto,
  ReviewDecideRequestDto,
  ReviewDecideResponseDto,
  ReviewDecisionDto,
  ReviewReopenRequestDto,
  ReviewReopenResultDto,
  SubmissionDetailDto,
} from '@hr-event/contracts'
import type { ReviewHistoryFilters, ReviewQueueFilters } from '../types'

export const reviewService = {
  queue: (eventId: string, filters: ReviewQueueFilters) =>
    apiClient
      .get<PaginatedResponse<EventPersonDto>>('/v1/staff/person/list', {
        params: {
          eventId,
          page: filters.page,
          pageSize: filters.pageSize,
          search: filters.search?.trim() || undefined,
          workflowId: filters.workflowId || undefined,
          stageId: filters.stageId || undefined,
        },
      })
      .then((res) => res.data),

  history: (eventId: string, filters: ReviewHistoryFilters) =>
    apiClient
      .get<PaginatedResponse<ReviewDecisionDto>>('/v1/staff/review/list', {
        params: {
          eventId,
          page: filters.page,
          pageSize: filters.pageSize,
          eventPersonId: filters.eventPersonId || undefined,
        },
      })
      .then((res) => res.data),

  decide: (input: ReviewDecideRequestDto) =>
    apiClient
      .post<ApiResponse<ReviewDecideResponseDto>>(
        '/v1/staff/review/decide',
        input,
      )
      .then((res) => res.data.data),

  decideBulk: (input: ReviewDecideBulkRequestDto) =>
    apiClient
      .post<ApiResponse<ReviewBulkResultDto>>(
        '/v1/staff/review/decide-bulk',
        input,
      )
      .then((res) => res.data.data),

  reopen: (input: ReviewReopenRequestDto) =>
    apiClient
      .post<ApiResponse<ReviewReopenResultDto>>(
        '/v1/staff/review/reopen',
        input,
      )
      .then((res) => res.data.data),

  addDirectly: (input: ReviewAddDirectlyRequestDto) =>
    apiClient
      .post<ApiResponse<ReviewDecideResponseDto>>(
        '/v1/staff/review/add-directly',
        input,
      )
      .then((res) => res.data.data),

  submission: (submissionId: string) =>
    apiClient
      .get<ApiResponse<SubmissionDetailDto>>(
        `/v1/staff/submission/get/${submissionId}`,
      )
      .then((res) => res.data.data),
}
