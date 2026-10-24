import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type { EventDto, WorkflowDto } from '@hr-event/contracts'

export const eventWorkflowApi = {
  /** GET /v1/staff/event/list */
  listEvents: () =>
    apiClient<PaginatedResponse<EventDto> | ApiResponse<EventDto[]>>('/v1/staff/event/list'),

  /** GET /v1/staff/workflow/list?eventId= */
  listWorkflows: (eventId: string) => {
    const qs = new URLSearchParams({ eventId })
    return apiClient<ApiResponse<WorkflowDto[]>>(`/v1/staff/workflow/list?${qs.toString()}`)
  },
}
