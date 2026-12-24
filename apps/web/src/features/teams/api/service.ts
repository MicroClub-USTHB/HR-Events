import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateTeamDto,
  TeamCommentDto,
  TeamDto,
  UpdateTeamDto,
} from '@hr-event/contracts'

// The API's largest page (PaginationMaxPageSize).
const PAGE_SIZE = 100

const listPage = (eventId: string, page: number) =>
  apiClient
    .get<PaginatedResponse<TeamDto>>('/v1/staff/team/list', {
      params: { eventId, page, pageSize: PAGE_SIZE },
    })
    .then((res) => res.data)

export const teamsService = {
  // The screen shows every active team of the event at once, so every page is read.
  // The API leaves archived teams out of the list.
  list: async (eventId: string) => {
    const first = await listPage(eventId, 1)
    const teams = [...first.data]
    const pages = Math.ceil(first.total / PAGE_SIZE)
    for (let page = 2; page <= pages; page++) {
      teams.push(...(await listPage(eventId, page)).data)
    }
    return teams
  },

  create: (input: CreateTeamDto) =>
    apiClient
      .post<ApiResponse<TeamDto>>('/v1/staff/team/create', input)
      .then((res) => res.data.data),

  update: (id: string, input: UpdateTeamDto) =>
    apiClient
      .put<ApiResponse<TeamDto>>(`/v1/staff/team/update/${id}`, input)
      .then((res) => res.data.data),

  // Oldest first, as the API returns them.
  listComments: (teamId: string) =>
    apiClient
      .get<ApiResponse<TeamCommentDto[]>>(
        `/v1/staff/team/comment/list/${teamId}`,
      )
      .then((res) => res.data.data),

  createComment: (teamId: string, body: string) =>
    apiClient
      .post<ApiResponse<TeamCommentDto>>(
        `/v1/staff/team/comment/create/${teamId}`,
        { body },
      )
      .then((res) => res.data.data),

  deleteComment: (id: string) =>
    apiClient
      .delete<ApiResponse<TeamCommentDto>>(
        `/v1/staff/team/comment/delete/${id}`,
      )
      .then((res) => res.data.data),

  archive: (id: string) =>
    apiClient
      .post<ApiResponse<TeamDto>>(`/v1/staff/team/archive/${id}`)
      .then((res) => res.data.data),

  // Lists a team a registrant named on the registration form's team list.
  approve: (id: string) =>
    apiClient
      .post<ApiResponse<TeamDto>>(`/v1/staff/team/approve/${id}`)
      .then((res) => res.data.data),
}
