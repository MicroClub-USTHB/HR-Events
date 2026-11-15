import type {
  SubmissionPullResponseDto,
  SubmissionStatusDto,
} from '@hr-event/contracts'
import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'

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
}
