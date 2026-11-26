import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse } from '@/shared/types'
import type { IAuthMeResponse } from '@hr-event/contracts'

export const authService = {
  me: () =>
    apiClient
      .get<ApiResponse<IAuthMeResponse>>('/v1/staff/auth/me')
      .then((res) => res.data.data),

  logout: () => apiClient.post('/v1/staff/auth/logout').then(() => undefined),
}
