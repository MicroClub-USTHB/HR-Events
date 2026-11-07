import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  AssignEventPersonTeamDto,
  EventPersonDto,
  UpdateEventPersonDto,
} from '@hr-event/contracts'
import type { PeopleListParams } from '../types'

export const peopleService = {
  // axios leaves out undefined params, so the optional filters are only sent when set.
  list: (params: PeopleListParams) =>
    apiClient
      .get<PaginatedResponse<EventPersonDto>>('/v1/staff/person/list', {
        params,
      })
      .then((res) => res.data),

  get: (eventPersonId: string) =>
    apiClient
      .get<ApiResponse<EventPersonDto>>(`/v1/staff/person/get/${eventPersonId}`)
      .then((res) => res.data.data),

  update: (eventPersonId: string, input: UpdateEventPersonDto) =>
    apiClient
      .put<ApiResponse<EventPersonDto>>(
        `/v1/staff/person/update/${eventPersonId}`,
        input,
      )
      .then((res) => res.data.data),

  assignTeam: (eventPersonId: string, input: AssignEventPersonTeamDto) =>
    apiClient
      .put<ApiResponse<EventPersonDto>>(
        `/v1/staff/person/assign-team/${eventPersonId}`,
        input,
      )
      .then((res) => res.data.data),
}
