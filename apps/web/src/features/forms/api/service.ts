import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateFormDto,
  CreateFormFieldDto,
  FormDetailDto,
  FormDto,
  FormFieldDto,
  LinkWebhookDto,
  UpdateFormDto,
  UpdateFormFieldDto,
} from '@hr-event/contracts'

// The API's largest page (PaginationMaxPageSize).
const PAGE_SIZE = 100

const listPage = (eventId: string, page: number) =>
  apiClient
    .get<PaginatedResponse<FormDto>>('/v1/staff/form/list', {
      params: { eventId, page, pageSize: PAGE_SIZE },
    })
    .then((res) => res.data)

// Every form call answers with the form (or field) after the change.
const data = <T>(res: { data: ApiResponse<T> }) => res.data.data

export const formsService = {
  // An event has a handful of forms: the tab shows them all, so every page is read.
  list: async (eventId: string) => {
    const first = await listPage(eventId, 1)
    const forms = [...first.data]
    const pages = Math.ceil(first.total / PAGE_SIZE)
    for (let page = 2; page <= pages; page++) {
      forms.push(...(await listPage(eventId, page)).data)
    }
    return forms
  },

  get: (id: string) =>
    apiClient
      .get<ApiResponse<FormDetailDto>>(`/v1/staff/form/get/${id}`)
      .then(data),

  create: (input: CreateFormDto) =>
    apiClient
      .post<ApiResponse<FormDetailDto>>('/v1/staff/form/create', input)
      .then(data),

  update: (id: string, input: UpdateFormDto) =>
    apiClient
      .put<ApiResponse<FormDto>>(`/v1/staff/form/update/${id}`, input)
      .then(data),

  archive: (id: string) =>
    apiClient
      .post<ApiResponse<FormDto>>(`/v1/staff/form/archive/${id}`)
      .then(data),

  open: (id: string) =>
    apiClient
      .post<ApiResponse<FormDto>>(`/v1/staff/form/open/${id}`)
      .then(data),

  close: (id: string) =>
    apiClient
      .post<ApiResponse<FormDto>>(`/v1/staff/form/close/${id}`)
      .then(data),

  // The secret goes to the API once and is never read back: responses only say webhookLinked.
  linkWebhook: (id: string, input: LinkWebhookDto) =>
    apiClient
      .post<ApiResponse<FormDto>>(`/v1/staff/form/link-webhook/${id}`, input)
      .then(data),

  syncWebhook: (id: string) =>
    apiClient
      .post<ApiResponse<FormDto>>(`/v1/staff/form/sync-webhook/${id}`)
      .then(data),

  createField: (input: CreateFormFieldDto) =>
    apiClient
      .post<ApiResponse<FormFieldDto>>('/v1/staff/form/field/create', input)
      .then(data),

  updateField: (fieldId: string, input: UpdateFormFieldDto) =>
    apiClient
      .put<ApiResponse<FormFieldDto>>(
        `/v1/staff/form/field/update/${fieldId}`,
        input,
      )
      .then(data),

  // Answers with every field of the form in its new order.
  reorderFields: (formId: string, fieldIds: string[]) =>
    apiClient
      .put<ApiResponse<FormFieldDto[]>>(
        `/v1/staff/form/field/reorder/${formId}`,
        {
          fieldIds,
        },
      )
      .then(data),

  deleteField: (fieldId: string) =>
    apiClient
      .delete<ApiResponse<{ success: boolean }>>(
        `/v1/staff/form/field/delete/${fieldId}`,
      )
      .then(data),
}
