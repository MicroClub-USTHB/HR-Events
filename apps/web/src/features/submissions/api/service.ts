import type {
  SubmissionDetailDto,
  SubmissionListItemDto,
  SubmissionPullResponseDto,
  SubmissionStatusDto,
} from '@hr-event/contracts'
import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type { SubmissionListParams } from '../types'

const formPath = (formId: string) => encodeURIComponent(formId)

export const submissionsService = {
  // How many registrations are waiting for MCID, the last pull and the last error; the API requires events.create.
  status: (formId: string) =>
    apiClient
      .get<ApiResponse<SubmissionStatusDto>>(
        `/v1/staff/submission/status/${formPath(formId)}`,
      )
      .then((res) => res.data.data),

  // One pass over MCID from the stored cursor. The API answers 409 while another pull is running.
  pull: (formId: string) =>
    apiClient
      .post<ApiResponse<SubmissionPullResponseDto>>(
        `/v1/staff/submission/pull/${formPath(formId)}`,
      )
      .then((res) => res.data.data),

  // The interim bridge until MCID's project-key read exists: the MCID admin CSV export goes through the same ingestion.
  importCsv: (formId: string, file: File) => {
    const body = new FormData()
    body.append('file', file)
    return apiClient
      .post<ApiResponse<SubmissionPullResponseDto>>(
        `/v1/staff/submission/import-csv/${formPath(formId)}`,
        body,
      )
      .then((res) => res.data.data)
  },

  // A page of a form's responses; the API filters, searches and pages it (events.responses.read).
  list: (params: SubmissionListParams) =>
    apiClient
      .get<PaginatedResponse<SubmissionListItemDto>>(
        '/v1/staff/submission/list',
        { params },
      )
      .then((res) => res.data),

  // Every answer of one submission, with the person's other submissions (events.responses.read).
  get: (id: string) =>
    apiClient
      .get<ApiResponse<SubmissionDetailDto>>(
        `/v1/staff/submission/get/${encodeURIComponent(id)}`,
      )
      .then((res) => res.data.data),
}
