import { z } from 'zod'
import { EnumCheckinStatusCodeError } from '@hr-event/contracts'
import type {
  CheckinAttendanceDto,
  CheckinCodeResponseDto,
  CheckinScanResponseDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  Attendance,
  CheckinCode,
  ReissuedCode,
  ScanFailure,
  ScanOutcome,
  ScanRejectionReason,
} from '../types'

export function toScanOutcome(dto: CheckinScanResponseDto): ScanOutcome {
  return {
    alreadyCheckedIn: dto.result === 'already_checked_in',
    checkedInAt: new Date(dto.checkedInAt),
    person: { ...dto.person },
  }
}

// `checkedInBy` (the scanner's Discord id) is not shown, so it is not carried.
export function toAttendance(dto: CheckinAttendanceDto): Attendance {
  return {
    id: dto.id,
    eventPersonId: dto.eventPersonId,
    issuedAt: new Date(dto.issuedAt),
    checkedInAt: dto.checkedInAt === null ? null : new Date(dto.checkedInAt),
    person: { ...dto.person },
  }
}

// Only a PNG data URL may become an <img src>; anything else is refused rather than rendered.
const PNG_DATA_URL = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/

// The raw token a reissue sends is dropped: the reissue dialog only shows the image.
export function toReissuedCode(
  dto: Pick<CheckinCodeResponseDto, 'qr' | 'issuedAt'>,
): ReissuedCode | null {
  if (!PNG_DATA_URL.test(dto.qr)) {
    return null
  }
  return { qrImage: dto.qr, issuedAt: new Date(dto.issuedAt) }
}

// A person's details keep the token, so HR can read it out when the QR will not scan.
export function toCheckinCode(dto: CheckinCodeResponseDto): CheckinCode | null {
  const image = toReissuedCode(dto)
  return image && { ...image, token: dto.token }
}

/** The person holds no active code: not accepted yet, or never issued one. */
export function isNoActiveCode(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    statusCodeOf(error) === EnumCheckinStatusCodeError.notFound
  )
}

// The API's error body carries a 5-digit statusCode.
const errorBodySchema = z.object({ statusCode: z.number().optional() })

function statusCodeOf(error: ApiError): number | undefined {
  const body = errorBodySchema.safeParse(error.body)
  return body.success ? body.data.statusCode : undefined
}

// Matched by statusCode, not HTTP status: the 404s and 409s each have several causes.
const REJECTIONS: Partial<
  Record<number, { reason: ScanRejectionReason; message: string }>
> = {
  [EnumCheckinStatusCodeError.notFound]: {
    reason: 'not_found',
    message: 'This code is not known. Ask the person for their latest email.',
  },
  [EnumCheckinStatusCodeError.revoked]: {
    reason: 'revoked',
    message:
      'This code was replaced by a newer one. Ask the person for their latest email.',
  },
  [EnumCheckinStatusCodeError.wrongEvent]: {
    reason: 'wrong_event',
    message: 'This code belongs to another event. Check the selected event.',
  },
  [EnumCheckinStatusCodeError.notAccepted]: {
    reason: 'not_accepted',
    message: 'This person is not accepted for this event.',
  },
  [EnumCheckinStatusCodeError.noAttendedStage]: {
    reason: 'no_attended_stage',
    message:
      "This person's workflow has no attended stage. Ask HR to add one, then scan again.",
  },
}

const RETRY_MESSAGE =
  'The scan did not reach the server. Check the connection, then retry.'

export function toScanFailure(error: unknown): ScanFailure {
  if (!(error instanceof ApiError)) {
    return { kind: 'retryable', message: RETRY_MESSAGE }
  }
  const known = REJECTIONS[statusCodeOf(error) ?? -1]
  if (known) {
    return { kind: 'rejected', ...known }
  }
  if (error.status === 403) {
    return {
      kind: 'rejected',
      reason: 'forbidden',
      message: 'You do not have permission to check people in.',
    }
  }
  // A malformed code (e.g. a QR that is not ours, or a typo) fails the API's validation.
  if (error.status === 400 || error.status === 422) {
    return {
      kind: 'rejected',
      reason: 'invalid',
      message: 'This is not a valid check-in code.',
    }
  }
  // No answer (status 0) or a server error: the same scan can be sent again safely.
  if (error.status === 0) {
    return { kind: 'retryable', message: RETRY_MESSAGE }
  }
  return {
    kind: 'retryable',
    message: 'The server could not record the scan. Retry in a moment.',
  }
}

/** A failure of the attendance list or a reissue, worded for HR. */
export function toCheckinErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Try again.'
  }
  if (error.status === 0) {
    return 'The server cannot be reached. Check your connection, then retry.'
  }
  if (error.status === 403) {
    return 'You do not have permission to do this.'
  }
  // A reissue needs an active code to replace; the list reloads to show the current state.
  if (statusCodeOf(error) === EnumCheckinStatusCodeError.notFound) {
    return 'This person has no active code to replace.'
  }
  return 'Something went wrong. Try again.'
}
