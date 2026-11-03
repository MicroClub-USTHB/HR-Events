import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateEventDto,
  CreateEventPhaseDto,
  EventDto,
  EventPhaseDto,
  ReorderEventPhasesDto,
  UpdateEventDto,
  UpdateEventPhaseDto,
} from '@hr-event/contracts'
import type { EventFilters } from '../types'

export const eventsService = {
  // axios leaves out undefined params, so search and phaseId are only sent when set.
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

// The club-wide phase list (S3): one unpaginated list, already ordered by position.
export const eventPhasesService = {
  list: () =>
    apiClient
      .get<ApiResponse<EventPhaseDto[]>>('/v1/staff/event-phase/list')
      .then((res) => res.data.data),

  create: (input: CreateEventPhaseDto) =>
    apiClient
      .post<ApiResponse<EventPhaseDto>>('/v1/staff/event-phase/create', input)
      .then((res) => res.data.data),

  rename: (id: string, input: UpdateEventPhaseDto) =>
    apiClient
      .put<ApiResponse<EventPhaseDto>>(
        `/v1/staff/event-phase/update/${id}`,
        input,
      )
      .then((res) => res.data.data),

  // Sends every phase id in the new order; the API answers with the renumbered list.
  reorder: (input: ReorderEventPhasesDto) =>
    apiClient
      .put<ApiResponse<EventPhaseDto[]>>('/v1/staff/event-phase/reorder', input)
      .then((res) => res.data.data),

  delete: (id: string) =>
    apiClient
      .delete<ApiResponse<EventPhaseDto>>(`/v1/staff/event-phase/delete/${id}`)
      .then((res) => res.data.data),
}
