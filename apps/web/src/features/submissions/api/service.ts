import type { SubmissionStatusDto } from '@hr-event/contracts'
import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'

export const submissionsService = {
  // How many registrations are waiting for MCID; the API requires events.create.
  status: (formId: string) =>
    apiClient
      .get<ApiResponse<SubmissionStatusDto>>(
        `/v1/staff/submission/status/${formId}`,
      )
      .then((res) => res.data.data),
}
