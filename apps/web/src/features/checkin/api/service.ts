import { apiClient } from '@/shared/lib/api-client'
import type { ApiResponse, PaginatedResponse } from '@/shared/types'
import type {
  CheckinAttendanceDto,
  CheckinCodeResponseDto,
  CheckinReissueResponseDto,
  CheckinScanRequestDto,
  CheckinScanResponseDto,
} from '@hr-event/contracts'

export const checkinService = {
  // `signal` lets the volunteer drop a stalled request and send the same scan again.
  scan: (input: CheckinScanRequestDto, signal?: AbortSignal) =>
    apiClient
      .post<ApiResponse<CheckinScanResponseDto>>(
        '/v1/staff/checkin/scan',
        input,
        { signal },
      )
      .then((res) => res.data.data),

  list: (params: { eventId: string; page: number; pageSize: number }) =>
    apiClient
      .get<PaginatedResponse<CheckinAttendanceDto>>('/v1/staff/checkin/list', {
        params,
      })
      .then((res) => res.data),

  reissue: (eventPersonId: string) =>
    apiClient
      .post<ApiResponse<CheckinReissueResponseDto>>(
        `/v1/staff/checkin/reissue/${eventPersonId}`,
      )
      .then((res) => res.data.data),

  getCode: (eventPersonId: string) =>
    apiClient
      .get<ApiResponse<CheckinCodeResponseDto>>(
        `/v1/staff/checkin/code/${eventPersonId}`,
      )
      .then((res) => res.data.data),
}
