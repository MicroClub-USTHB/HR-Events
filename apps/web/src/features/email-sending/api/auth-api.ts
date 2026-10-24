import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'
import type { MeDto } from '@hr-event/contracts'

export const authApi = {
  /** GET /v1/staff/auth/me */
  me: () => apiClient<ApiResponse<MeDto>>('/v1/staff/auth/me'),
}
