import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  AssignEventPersonTeamDto,
  EventPeopleSummaryDto,
  EventPersonDto,
  PersonMismatchDto,
  ResolvedPersonMismatchDto,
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

  // Every person of an event, a page of 100 (the API's largest) at a time, for the team review queue.
  listEveryone: async (eventId: string) => {
    const pageSize = 100
    const first = await peopleService.list({ eventId, page: 1, pageSize })
    const pages = Math.ceil(first.total / pageSize)
    const rest = await Promise.all(
      Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
        peopleService.list({ eventId, page: index + 2, pageSize }),
      ),
    )
    return [first, ...rest].flatMap((page) => page.data)
  },

  summary: (eventId: string) =>
    apiClient
      .get<ApiResponse<EventPeopleSummaryDto>>('/v1/staff/person/summary', {
        params: { eventId },
      })
      .then((res) => res.data.data),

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

  // Unresolved ones only (the API's default).
  listMismatches: (params: {
    eventId: string
    page: number
    pageSize: number
  }) =>
    apiClient
      .get<PaginatedResponse<PersonMismatchDto>>(
        '/v1/staff/person/mismatch/list',
        { params },
      )
      .then((res) => res.data),

  // `dismiss`: the two are different people, and the pair is never recorded again.
  resolveMismatch: (id: string, dismiss: boolean) =>
    apiClient
      .put<ApiResponse<ResolvedPersonMismatchDto>>(
        `/v1/staff/person/mismatch/${dismiss ? 'dismiss' : 'resolve'}/${id}`,
      )
      .then((res) => res.data.data),
}
