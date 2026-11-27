import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateEventDto,
  EventDto,
  UpdateEventDto,
} from '@hr-event/contracts'
import type { EventFilters } from '../types'

export const eventsService = {
  // axios leaves out undefined params, so search is only sent when set.
  list: (filters: EventFilters) =>
    apiClient
      .get<PaginatedResponse<EventDto>>('/v1/staff/event/list', {
        params: filters,
      })
      .then((res) => res.data),

  get: (id: string) =>
    apiClient
      .get<ApiResponse<EventDto>>(`/v1/staff/event/get/${id}`)
      .then((res) => res.data.data),

  create: (input: CreateEventDto) =>
    apiClient
      .post<ApiResponse<EventDto>>('/v1/staff/event/create', input)
      .then((res) => res.data.data),

  update: (id: string, input: UpdateEventDto) =>
    apiClient
      .put<ApiResponse<EventDto>>(`/v1/staff/event/update/${id}`, input)
      .then((res) => res.data.data),

  archive: (id: string) =>
    apiClient
      .post<ApiResponse<EventDto>>(`/v1/staff/event/archive/${id}`)
      .then((res) => res.data.data),
}
