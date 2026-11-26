import type {
  PublicFormDto,
  SubmitAnswersRequestDto,
  SubmitAnswersResponseDto,
} from '@hr-event/contracts'
import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'

const slugPath = (slug: string) => encodeURIComponent(slug)

export const publicFormsService = {
  // Answers while the form is open; 404 for an unknown link, 410 for a closed form.
  get: (slug: string) =>
    apiClient
      .get<ApiResponse<PublicFormDto>>(`/v1/public/form/get/${slugPath(slug)}`)
      .then((res) => res.data.data),

  // Answers 202 once the API has stored the registration; MCID is reached in the background.
  submit: (slug: string, body: SubmitAnswersRequestDto) =>
    apiClient
      .post<ApiResponse<SubmitAnswersResponseDto>>(
        `/v1/public/submission/submit/${slugPath(slug)}`,
        body,
      )
      .then((res) => res.data.data),
}
