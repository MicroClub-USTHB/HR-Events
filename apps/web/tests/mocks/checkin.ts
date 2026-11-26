import { http, HttpResponse } from 'msw'
import type {
  CheckinAttendanceDto,
  CheckinReissueResponseDto,
  CheckinScanResponseDto,
} from '@hr-event/contracts'
import { apiUrl, corsHeaders, eventDto } from './handlers'

// Check-in fixtures typed with the contract, so a contract change breaks the tests (scope S13).
// Handlers are added per test with server.use(...).

export const scanTokenValue = 'kJx8vQm2Zr4tN7bW1cYd9eFg3hLp6sAu0iKo5jTq8Ex'

export const checkedInDto: CheckinScanResponseDto = {
  result: 'checked_in',
  alreadyCheckedIn: false,
  checkedInAt: '2026-12-05T08:41:12.000Z',
  person: { name: 'Sara B.', type: 'participant', team: 'Les Codeurs' },
}

export const alreadyCheckedInDto: CheckinScanResponseDto = {
  ...checkedInDto,
  result: 'already_checked_in',
  alreadyCheckedIn: true,
}

export const arrivedAttendanceDto: CheckinAttendanceDto = {
  id: '7a1b2c3d-0000-4000-8000-000000000001',
  eventPersonId: '8b2c3d4e-0000-4000-8000-000000000001',
  eventId: eventDto.id,
  issuedAt: '2026-12-01T10:00:00.000Z',
  checkedInAt: '2026-12-05T08:41:12.000Z',
  checkedInBy: '123456789012345678',
  person: { name: 'Sara B.', type: 'participant', team: 'Les Codeurs' },
}

export const waitingAttendanceDto: CheckinAttendanceDto = {
  id: '7a1b2c3d-0000-4000-8000-000000000002',
  eventPersonId: '8b2c3d4e-0000-4000-8000-000000000002',
  eventId: eventDto.id,
  issuedAt: '2026-12-01T10:05:00.000Z',
  checkedInAt: null,
  checkedInBy: null,
  person: { name: 'Yacine M.', type: 'staff', team: null },
}

// A 1x1 PNG: enough for the dialog to render an image.
export const reissueDto: CheckinReissueResponseDto = {
  token: 'nEwT0kenValue_0123456789abcdefghijklmnopqrs',
  issuedAt: '2026-12-05T09:00:00.000Z',
  qr: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
}

export const checkinError = (status: number, statusCode: number) =>
  HttpResponse.json(
    { statusCode, message: 'Refused' },
    { status, headers: corsHeaders },
  )

export const scanHandler = (body: CheckinScanResponseDto = checkedInDto) =>
  http.post(`${apiUrl}/v1/staff/checkin/scan`, () =>
    HttpResponse.json({ data: body }, { headers: corsHeaders }),
  )

export const attendanceHandler = (
  rows: CheckinAttendanceDto[] = [arrivedAttendanceDto, waitingAttendanceDto],
) =>
  http.get(`${apiUrl}/v1/staff/checkin/list`, () =>
    HttpResponse.json(
      { data: rows, total: rows.length, page: 1, pageSize: 20 },
      { headers: corsHeaders },
    ),
  )

export const reissueHandler = () =>
  http.post(`${apiUrl}/v1/staff/checkin/reissue/:eventPersonId`, () =>
    HttpResponse.json(
      { data: reissueDto },
      { status: 201, headers: corsHeaders },
    ),
  )
