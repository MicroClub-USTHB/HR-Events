import { describe, expect, it } from 'vitest'
import { EnumCheckinStatusCodeError } from '@hr-event/contracts'
import {
  toAttendance,
  toCheckinErrorMessage,
  toReissuedCode,
  toScanFailure,
  toScanOutcome,
} from '@/features/checkin/api/mappers'
import { ApiError } from '@/shared/types'
import {
  alreadyCheckedInDto,
  arrivedAttendanceDto,
  checkedInDto,
  reissueDto,
  waitingAttendanceDto,
} from '../../../mocks/checkin'

const refused = (status: number, statusCode: number) =>
  new ApiError(status, 'Refused', { statusCode })

describe('checkin mappers', () => {
  it('maps a first arrival with its time as a Date', () => {
    expect(toScanOutcome(checkedInDto)).toEqual({
      alreadyCheckedIn: false,
      checkedInAt: new Date('2026-12-05T08:41:12.000Z'),
      person: { name: 'Sara B.', type: 'participant', team: 'Les Codeurs' },
    })
  })

  it('maps a repeat scan from its result', () => {
    expect(toScanOutcome(alreadyCheckedInDto).alreadyCheckedIn).toBe(true)
  })

  it('maps attendance rows, keeping a missing arrival as null', () => {
    expect(toAttendance(arrivedAttendanceDto)).toEqual({
      id: arrivedAttendanceDto.id,
      eventPersonId: arrivedAttendanceDto.eventPersonId,
      issuedAt: new Date('2026-12-01T10:00:00.000Z'),
      checkedInAt: new Date('2026-12-05T08:41:12.000Z'),
      person: arrivedAttendanceDto.person,
    })
    expect(toAttendance(waitingAttendanceDto).checkedInAt).toBeNull()
  })

  it('keeps the reissued image and drops the raw token', () => {
    const code = toReissuedCode(reissueDto)
    expect(code).toEqual({
      qrImage: reissueDto.qr,
      issuedAt: new Date('2026-12-05T09:00:00.000Z'),
    })
    expect(JSON.stringify(code)).not.toContain(reissueDto.token)
  })

  it('refuses an image that is not a PNG data URL', () => {
    expect(
      toReissuedCode({ ...reissueDto, qr: 'javascript:alert(1)' }),
    ).toBeNull()
    expect(
      toReissuedCode({ ...reissueDto, qr: 'https://example.com/qr.png' }),
    ).toBeNull()
  })

  it.each([
    [404, EnumCheckinStatusCodeError.notFound, 'not_found'],
    [404, EnumCheckinStatusCodeError.revoked, 'revoked'],
    [409, EnumCheckinStatusCodeError.wrongEvent, 'wrong_event'],
    [409, EnumCheckinStatusCodeError.notAccepted, 'not_accepted'],
    [409, EnumCheckinStatusCodeError.noAttendedStage, 'no_attended_stage'],
  ])('rejects a %i with statusCode %i as %s', (status, statusCode, reason) => {
    const failure = toScanFailure(refused(status, statusCode))
    expect(failure).toMatchObject({ kind: 'rejected', reason })
    expect(failure.message).not.toBe('')
  })

  it('rejects a missing permission and an invalid code', () => {
    expect(toScanFailure(new ApiError(403, 'Forbidden'))).toMatchObject({
      kind: 'rejected',
      reason: 'forbidden',
    })
    expect(toScanFailure(new ApiError(400, 'Bad request'))).toMatchObject({
      kind: 'rejected',
      reason: 'invalid',
    })
  })

  it('lets a lost connection or a server error be retried', () => {
    expect(toScanFailure(new ApiError(0, 'Network Error')).kind).toBe(
      'retryable',
    )
    expect(toScanFailure(new ApiError(503, 'Unavailable')).kind).toBe(
      'retryable',
    )
    expect(toScanFailure(new Error('boom')).kind).toBe('retryable')
  })

  it('words list and reissue failures for HR', () => {
    expect(toCheckinErrorMessage(new ApiError(0, 'Network Error'))).toMatch(
      /cannot be reached/,
    )
    expect(toCheckinErrorMessage(new ApiError(403, 'Forbidden'))).toMatch(
      /permission/,
    )
    expect(
      toCheckinErrorMessage(refused(404, EnumCheckinStatusCodeError.notFound)),
    ).toMatch(/no active code/)
    expect(toCheckinErrorMessage(new ApiError(500, 'Boom'))).toMatch(
      /Something went wrong/,
    )
  })
})
