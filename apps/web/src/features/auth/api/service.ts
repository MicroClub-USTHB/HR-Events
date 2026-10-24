import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'
import type { MeDto } from '@hr-event/contracts'

export const authService = {
  me: () =>
    apiClient
      .get<ApiResponse<MeDto>>('/v1/staff/auth/me')
      .then((res) => res.data.data),

  logout: () => apiClient.post('/v1/staff/auth/logout').then(() => undefined),
}
