import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreatePersonTypeDto,
  PersonTypeDto,
  UpdatePersonTypeDto,
} from '@hr-event/contracts'

// The API's largest page (PaginationMaxPageSize).
const PAGE_SIZE = 100

const listPage = (page: number) =>
  apiClient
    .get<PaginatedResponse<PersonTypeDto>>('/v1/staff/person-type/list', {
      params: { page, pageSize: PAGE_SIZE },
    })
    .then((res) => res.data)

export const personTypesService = {
  // The settings screen and the type pickers show the whole list, so every page is read.
  // The list holds archived types too, in the API's order.
  list: async () => {
    const first = await listPage(1)
    const types = [...first.data]
    const pages = Math.ceil(first.total / PAGE_SIZE)
    for (let page = 2; page <= pages; page++) {
      types.push(...(await listPage(page)).data)
    }
    return types
  },

  create: (input: CreatePersonTypeDto) =>
    apiClient
      .post<ApiResponse<PersonTypeDto>>('/v1/staff/person-type/create', input)
      .then((res) => res.data.data),

  rename: (id: string, input: UpdatePersonTypeDto) =>
    apiClient
      .put<ApiResponse<PersonTypeDto>>(
        `/v1/staff/person-type/update/${id}`,
        input,
      )
      .then((res) => res.data.data),

  archive: (id: string) =>
    apiClient
      .post<ApiResponse<PersonTypeDto>>(`/v1/staff/person-type/archive/${id}`)
      .then((res) => res.data.data),
}
