import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type { CreateEventDto, EventDto } from '@hr-event/contracts'
import type { EventFilters } from '../types'

export const eventsService = {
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
}
