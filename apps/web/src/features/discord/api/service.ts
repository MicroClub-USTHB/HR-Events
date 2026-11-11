import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateDiscordLayoutDto,
  DiscordDto,
  DiscordLayoutDto,
  LinkDiscordDto,
  ProvisionDiscordDto,
} from '@hr-event/contracts'

// The API's largest page (PaginationMaxPageSize).
const PAGE_SIZE = 100

const listLayoutPage = (page: number) =>
  apiClient
    .get<PaginatedResponse<DiscordLayoutDto>>('/v1/staff/discord-layout/list', {
      params: { page, pageSize: PAGE_SIZE },
    })
    .then((res) => res.data)

export const discordService = {
  // `null` when the event has no Discord.
  get: (eventId: string) =>
    apiClient
      .get<ApiResponse<DiscordDto | null>>(`/v1/staff/discord/get/${eventId}`)
      .then((res) => res.data.data),

  link: (eventId: string, input: LinkDiscordDto) =>
    apiClient
      .put<ApiResponse<DiscordDto>>(`/v1/staff/discord/link/${eventId}`, input)
      .then((res) => res.data.data),

  unlink: (eventId: string) =>
    apiClient
      .delete<ApiResponse<DiscordDto>>(`/v1/staff/discord/unlink/${eventId}`)
      .then((res) => res.data.data),

  provision: (eventId: string, input: ProvisionDiscordDto) =>
    apiClient
      .post<ApiResponse<DiscordDto>>(
        `/v1/staff/discord/provision/${eventId}`,
        input,
      )
      .then((res) => res.data.data),

  createScheduledEvent: (eventId: string) =>
    apiClient
      .post<ApiResponse<DiscordDto>>(
        `/v1/staff/discord/scheduled-event/${eventId}`,
      )
      .then((res) => res.data.data),

  // The settings screen and the provision picker show the whole list, so every page is read.
  listLayouts: async () => {
    const first = await listLayoutPage(1)
    const layouts = [...first.data]
    const pages = Math.ceil(first.total / PAGE_SIZE)
    for (let page = 2; page <= pages; page++) {
      layouts.push(...(await listLayoutPage(page)).data)
    }
    return layouts
  },

  createLayout: (input: CreateDiscordLayoutDto) =>
    apiClient
      .post<ApiResponse<DiscordLayoutDto>>(
        '/v1/staff/discord-layout/create',
        input,
      )
      .then((res) => res.data.data),

  // An update sends the whole template (name and definition), as a create does.
  updateLayout: (id: string, input: CreateDiscordLayoutDto) =>
    apiClient
      .put<ApiResponse<DiscordLayoutDto>>(
        `/v1/staff/discord-layout/update/${id}`,
        input,
      )
      .then((res) => res.data.data),

  deleteLayout: (id: string) =>
    apiClient
      .delete<ApiResponse<DiscordLayoutDto>>(
        `/v1/staff/discord-layout/delete/${id}`,
      )
      .then((res) => res.data.data),
}
