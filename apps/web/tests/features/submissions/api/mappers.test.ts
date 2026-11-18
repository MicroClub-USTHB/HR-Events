import { describe, expect, it } from 'vitest'
import {
  toLastErrorText,
  toPullResult,
  toSubmissionActionError,
  toSubmissionStatus,
} from '@/features/submissions/api/mappers'
import { ApiError } from '@/shared/types'

describe('toSubmissionStatus', () => {
  it('keeps every status field and turns the pull time into a Date', () => {
    expect(
      toSubmissionStatus({
        formId: '5e0a1b2c-0000-4000-8000-000000000001',
        waitingCount: 4,
        lastError: 'MCID unavailable',
        webhookInactive: true,
        lastPulledAt: '2026-11-15T10:15:00.000Z',
      }),
    ).toEqual({
      formId: '5e0a1b2c-0000-4000-8000-000000000001',
      waitingCount: 4,
      lastError: 'MCID unavailable',
      webhookInactive: true,
      lastPulledAt: new Date('2026-11-15T10:15:00.000Z'),
    })
  })

  it('words the stored failure for HR', () => {
    expect(
      toSubmissionStatus({
        formId: '5e0a1b2c-0000-4000-8000-000000000001',
        waitingCount: 0,
        lastError: 'McidUnavailableException',
        webhookInactive: false,
        lastPulledAt: null,
      }).lastError,
    ).toBe('Micro Club ID did not answer.')
  })

  it('keeps a form that was never pulled as null', () => {
    expect(
      toSubmissionStatus({
        formId: '5e0a1b2c-0000-4000-8000-000000000001',
        waitingCount: 0,
        lastError: null,
        webhookInactive: false,
        lastPulledAt: null,
      }).lastPulledAt,
    ).toBeNull()
  })
})

describe('toPullResult', () => {
  it('keeps the counts and turns the pull time into a Date', () => {
    expect(
      toPullResult({
        formId: '5e0a1b2c-0000-4000-8000-000000000001',
        newSubmissions: 12,
        skipped: 3,
        unlinked: 1,
        lastPulledAt: '2026-11-20T10:15:00.000Z',
      }),
    ).toEqual({
      formId: '5e0a1b2c-0000-4000-8000-000000000001',
      newSubmissions: 12,
      skipped: 3,
      unlinked: 1,
      lastPulledAt: new Date('2026-11-20T10:15:00.000Z'),
    })
  })
})

describe('toLastErrorText', () => {
  it('words an unreachable MCID for HR', () => {
    expect(toLastErrorText('McidUnavailableException')).toBe(
      'Micro Club ID did not answer.',
    )
  })

  it('passes a reason it does not know through unchanged', () => {
    expect(toLastErrorText('MCID responded with status 401')).toBe(
      'MCID responded with status 401',
    )
  })

  it('has no text when the last pull succeeded', () => {
    expect(toLastErrorText(null)).toBeNull()
  })
})

describe('toSubmissionActionError', () => {
  const fallback = 'The request failed. Try again.'

  it('explains a webhook MCID answered 410 Gone for', () => {
    expect(
      toSubmissionActionError(
        new ApiError(410, 'MCID responded with status 410'),
        fallback,
      ).message,
    ).toMatch(/webhook no longer exists/)
  })

  it('explains a form without a linked webhook', () => {
    expect(
      toSubmissionActionError(
        new ApiError(409, 'Form has no linked MCID webhook', {
          statusCode: 51502,
        }),
        fallback,
      ).message,
    ).toMatch(/has no linked MCID webhook/)
  })

  it('explains a pull that is already running', () => {
    expect(
      toSubmissionActionError(
        new ApiError(409, 'A pull is already running', { statusCode: 51503 }),
        fallback,
      ).message,
    ).toMatch(/already running/)
  })

  it('shows the API reason for a refused CSV', () => {
    expect(
      toSubmissionActionError(
        new ApiError(422, 'CSV import failed: row 2 has no submission id', {
          statusCode: 51504,
          message: 'CSV import failed: row 2 has no submission id',
        }),
        fallback,
      ).message,
    ).toBe('CSV import failed: row 2 has no submission id')
  })

  it('says the cursor is unchanged when MCID is unreachable', () => {
    expect(
      toSubmissionActionError(new ApiError(503, 'MCID unavailable'), fallback)
        .message,
    ).toMatch(/cursor was left unchanged/)
  })

  it('words a network failure, a refused permission and a 404', () => {
    expect(
      toSubmissionActionError(new ApiError(0, 'Network'), fallback).message,
    ).toMatch(/cannot be reached/)
    expect(
      toSubmissionActionError(new ApiError(403, 'Forbidden'), fallback).message,
    ).toMatch(/permission/)
    expect(
      toSubmissionActionError(new ApiError(404, 'Gone'), fallback).message,
    ).toMatch(/no longer exists/)
  })

  it('falls back for an unexpected 4xx and an unknown error', () => {
    expect(
      toSubmissionActionError(new ApiError(418, 'Teapot'), fallback).message,
    ).toBe(fallback)
    expect(toSubmissionActionError(new Error('boom'), fallback).message).toBe(
      fallback,
    )
  })
})
