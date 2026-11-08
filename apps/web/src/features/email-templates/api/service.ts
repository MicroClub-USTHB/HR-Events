import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'
import type {
  CreateEmailTemplateDto,
  EmailTemplateDto,
  EmailTemplatePreviewDto,
  PreviewEmailTemplateDto,
  UpdateEmailTemplateDto,
} from '@hr-event/contracts'

const BASE = '/v1/staff/email-template'

export const emailTemplatesService = {
  // Not paginated: the shared defaults, plus that event's overrides when an event is given.
  list: (eventId: string | null) =>
    apiClient
      .get<ApiResponse<EmailTemplateDto[]>>(`${BASE}/list`, {
        params: eventId ? { eventId } : {},
      })
      .then((res) => res.data.data),

  create: (input: CreateEmailTemplateDto) =>
    apiClient
      .post<ApiResponse<EmailTemplateDto>>(`${BASE}/create`, input)
      .then((res) => res.data.data),

  update: (id: string, input: UpdateEmailTemplateDto) =>
    apiClient
      .put<ApiResponse<EmailTemplateDto>>(`${BASE}/update/${id}`, input)
      .then((res) => res.data.data),

  remove: (id: string) =>
    apiClient
      .delete<ApiResponse<EmailTemplateDto>>(`${BASE}/delete/${id}`)
      .then((res) => res.data.data),

  preview: (input: PreviewEmailTemplateDto) =>
    apiClient
      .post<ApiResponse<EmailTemplatePreviewDto>>(`${BASE}/preview`, input)
      .then((res) => res.data.data),
}
