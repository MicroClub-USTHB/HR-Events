// UI types of check-in (scope S13). The QR token is an opaque server value: it travels in a scan request
// and in images, and is kept in one UI type only, `CheckinCode`, shown to events.create in a person's details.

/** Who a scanned or listed token belongs to. */
export interface CheckinPerson {
  name: string
  /** The person type's slug, e.g. `participant`. */
  type: string
  team: string | null
}

/** The answer to an accepted scan: a first arrival, or a repeat with the first arrival time. */
export interface ScanOutcome {
  alreadyCheckedIn: boolean
  checkedInAt: Date
  person: CheckinPerson
}

/** Why a scan was refused (the token is unknown, revoked, for another event, or the person cannot attend). */
export type ScanRejectionReason =
  | 'not_found'
  | 'revoked'
  | 'wrong_event'
  | 'not_accepted'
  | 'no_attended_stage'
  | 'invalid'
  | 'forbidden'

/**
 * A failed scan, already worded for the volunteer. `retryable` failures (no connection, server trouble) can
 * resend the same code safely; rejections cannot change by retrying.
 */
export type ScanFailure =
  | { kind: 'rejected'; reason: ScanRejectionReason; message: string }
  | { kind: 'retryable'; message: string }

/** One attendance row: an active token of the event and its arrival, if any. */
export interface Attendance {
  id: string
  eventPersonId: string
  issuedAt: Date
  checkedInAt: Date | null
  person: CheckinPerson
}

/** The fresh code after a reissue: its image (a PNG data URL) and when it was issued, no raw token. */
export interface ReissuedCode {
  qrImage: string
  issuedAt: Date
}

/** A person's active code in their details: the image plus the token, typed at the door when a QR will not scan. */
export interface CheckinCode extends ReissuedCode {
  token: string
}

/** An event the volunteer can check people in for. */
export interface CheckinEventOption {
  id: string
  name: string
}

export interface AttendanceFilters {
  page: number
  pageSize: number
}

export const CHECKIN_VIEWS = ['scan', 'attendance'] as const
export type CheckinView = (typeof CHECKIN_VIEWS)[number]
