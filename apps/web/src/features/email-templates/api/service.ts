import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CreateEmailTemplateDto,
  EmailDeliveryDto,
  EmailDeliveryListParams,
  EmailPreviewResult,
  EmailResendFailedRequest,
  EmailResendResult,
  EmailSendRequest,
  EmailSendResult,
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

const SEND_BASE = '/v1/staff/email'

export const emailSendsService = {
  // The recipient count and one rendered sample, for the workflow's people at the stage of that kind.
  preview: (input: EmailSendRequest) =>
    apiClient
      .post<ApiResponse<EmailPreviewResult>>(`${SEND_BASE}/preview`, input)
      .then((res) => res.data.data),

  // 202: the rows are queued and the worker delivers them in batches.
  send: (input: EmailSendRequest) =>
    apiClient
      .post<ApiResponse<EmailSendResult>>(`${SEND_BASE}/send`, input)
      .then((res) => res.data.data),

  // axios leaves out undefined params, so the status is only sent when set.
  list: (
    params: EmailDeliveryListParams & { page: number; pageSize: number },
  ) =>
    apiClient
      .get<PaginatedResponse<EmailDeliveryDto>>(`${SEND_BASE}/list`, {
        params,
      })
      .then((res) => res.data),

  resend: (id: string) =>
    apiClient
      .post<ApiResponse<EmailDeliveryDto>>(`${SEND_BASE}/resend/${id}`)
      .then((res) => res.data.data),

  resendFailed: (input: EmailResendFailedRequest) =>
    apiClient
      .post<ApiResponse<EmailResendResult>>(`${SEND_BASE}/resend-failed`, input)
      .then((res) => res.data.data),
}
