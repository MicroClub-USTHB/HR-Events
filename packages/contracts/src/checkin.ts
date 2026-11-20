// Wire shapes of check-in (spec S13): the QR token itself never travels in a
// list or a scan response; the scan reports who the person is and the arrival.
export interface CheckinPersonDto {
  name: string
  type: string
  team: string | null
}

export type CheckinScanResult = 'checked_in' | 'already_checked_in'

/**
 * Body of `POST /v1/staff/checkin/scan`: the opaque token and the event it is
 * scanned for.
 * @public
 */
export interface CheckinScanRequestDto {
  token: string
  eventId: string
}

/**
 * Response of `POST /v1/staff/checkin/scan`. A repeat scan answers
 * `already_checked_in` with the first arrival time; no form answers are ever
 * included.
 * @public
 */
export interface CheckinScanResponseDto {
  result: CheckinScanResult
  alreadyCheckedIn: boolean
  checkedInAt: string
  person: CheckinPersonDto
}

/**
 * One attendance row of `GET /v1/staff/checkin/list` (one active token of the
 * event): who the person is, when their token was issued and when they arrived.
 * @public
 */
export interface CheckinAttendanceDto {
  id: string
  eventPersonId: string
  eventId: string
  issuedAt: string
  checkedInAt: string | null
  checkedInBy: string | null
  person: CheckinPersonDto
}

/**
 * Response of `GET /v1/staff/checkin/code/:eventPersonId`: the active code's
 * token, issue time and QR image (HR shows them in the person's details).
 * @public
 */
export interface CheckinCodeResponseDto {
  token: string
  issuedAt: string
  qr: string
}

/**
 * Response of `POST /v1/staff/checkin/reissue/:eventPersonId`: the fresh
 * token, its issue time and its QR image (HR reissues and shows the code).
 * @public
 */
export interface CheckinReissueResponseDto {
  token: string
  issuedAt: string
  qr: string
}

/**
 * `statusCode` in the error body of the checkin module (51600 block).
 * Raised by the API's checkin exceptions and read by the web to word the refusal,
 * so both use this one list.
 * @public
 */
export enum EnumCheckinStatusCodeError {
  notFound = 51600,
  revoked = 51601,
  wrongEvent = 51602,
  notAccepted = 51603,
  noAttendedStage = 51604,
}
