import { apiClient } from '@/shared/lib/api-client'

import type { ApiResponse } from '@/shared/types'
import type {
  EmailSendRequest,
  EmailSendResult,
  EmailPreviewRequest,
  EmailPreviewResult,
  DeliveryRecord,
  EmailListParams,
  ResendFailedRequest,
  ResendResult,
  EmailCapabilities,
} from '../types'

const BASE = '/v1/staff/email'

/** POST /v1/staff/email/preview */
export function previewEmail(body: EmailPreviewRequest) {
  return apiClient<ApiResponse<EmailPreviewResult>>(`${BASE}/preview`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** POST /v1/staff/email/send — returns 202 */
export function sendEmail(body: EmailSendRequest) {
  return apiClient<ApiResponse<EmailSendResult>>(`${BASE}/send`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** GET /v1/staff/email/list?eventId=&status=&kind= */
export function listDeliveries(params: EmailListParams) {
  const qs = new URLSearchParams({ eventId: params.eventId })
  if (params.status) qs.set('status', params.status)
  if (params.kind) qs.set('kind', params.kind)
  return apiClient<ApiResponse<DeliveryRecord[]>>(`${BASE}/list?${qs.toString()}`)
}

/** POST /v1/staff/email/resend/:id */
export function resendOne(deliveryId: string) {
  return apiClient<ApiResponse<ResendResult>>(
    `${BASE}/resend/${encodeURIComponent(deliveryId)}`,
    {
      method: 'POST',
    },
  )
}

/** POST /v1/staff/email/resend-failed */
export function resendFailed(body: ResendFailedRequest) {
  return apiClient<ApiResponse<ResendResult>>(`${BASE}/resend-failed`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** GET /v1/staff/email/capabilities */
export function getEmailCapabilities() {
  return apiClient<ApiResponse<EmailCapabilities>>(`${BASE}/capabilities`)
}
