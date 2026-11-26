import { describe, expect, it } from 'vitest'
import {
  toLastErrorText,
  toPullResult,
  toResponsesError,
  toSubmissionActionError,
  toSubmissionDetail,
  toSubmissionListItem,
  toSubmissionListParams,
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

describe('toSubmissionListParams', () => {
  it('sends the calendar days as Algiers-day instants and leaves unset filters out', () => {
    expect(
      toSubmissionListParams('5e0a1b2c-0000-4000-8000-000000000001', {
        page: 2,
        pageSize: 50,
        dateFrom: '2026-11-01',
        dateTo: '2026-11-20',
      }),
    ).toEqual({
      formId: '5e0a1b2c-0000-4000-8000-000000000001',
      page: 2,
      pageSize: 50,
      search: undefined,
      current: undefined,
      linked: undefined,
      stageId: undefined,
      teamId: undefined,
      dateFrom: '2026-10-31T23:00:00.000Z',
      dateTo: '2026-11-20T22:59:59.999Z',
    })
  })

  it('keeps both booleans and the ids the filters set', () => {
    const params = toSubmissionListParams(
      '5e0a1b2c-0000-4000-8000-000000000001',
      {
        page: 1,
        pageSize: 20,
        current: false,
        linked: true,
        search: 'sara',
        stageId: '6b1f0b0e-2a56-4a54-9b0f-0c1d9f3a7a10',
        teamId: '3f2a6c1e-5b7d-4e9f-8a0b-1c2d3e4f5a61',
      },
    )

    expect(params.current).toBe(false)
    expect(params.linked).toBe(true)
    expect(params.search).toBe('sara')
    expect(params.stageId).toBe('6b1f0b0e-2a56-4a54-9b0f-0c1d9f3a7a10')
    expect(params.teamId).toBe('3f2a6c1e-5b7d-4e9f-8a0b-1c2d3e4f5a61')
  })
})

describe('toSubmissionListItem', () => {
  it('turns the received time into a Date and keeps the person and the preview', () => {
    expect(
      toSubmissionListItem({
        id: '5d2e1c3b-0000-4000-8000-000000000002',
        formId: '5e0a1b2c-0000-4000-8000-000000000001',
        receivedAt: '2026-11-20T09:58:00.000Z',
        isCurrent: true,
        submitterEmail: 'sara@example.com',
        submitterDiscordId: null,
        unlinkedReason: null,
        person: {
          id: '55e0a1b2-0000-4000-8000-000000000003',
          name: 'Sara B.',
          email: 'sara@example.com',
          discordId: '123456789012345678',
        },
        eventPerson: {
          id: 'b7c1a1b2-0000-4000-8000-000000000004',
          stageName: 'Screening',
          teamName: 'Les Codeurs',
        },
        preview: { name: 'Sara B.' },
        createdAt: '2026-11-20T09:58:00.000Z',
        updatedAt: '2026-11-20T09:58:00.000Z',
      }),
    ).toEqual({
      id: '5d2e1c3b-0000-4000-8000-000000000002',
      receivedAt: new Date('2026-11-20T09:58:00.000Z'),
      isCurrent: true,
      submitterEmail: 'sara@example.com',
      submitterDiscordId: null,
      person: {
        id: '55e0a1b2-0000-4000-8000-000000000003',
        name: 'Sara B.',
        email: 'sara@example.com',
        discordId: '123456789012345678',
      },
      eventPerson: {
        id: 'b7c1a1b2-0000-4000-8000-000000000004',
        stageName: 'Screening',
        teamName: 'Les Codeurs',
      },
      preview: { name: 'Sara B.' },
    })
  })
})

describe('toSubmissionDetail', () => {
  it('maps every answer and the history dates', () => {
    const detail = toSubmissionDetail({
      id: '5d2e1c3b-0000-4000-8000-000000000002',
      formId: '5e0a1b2c-0000-4000-8000-000000000001',
      mcidSubmissionId: 'mcid-1',
      clientRef: 'ref-1',
      receivedAt: '2026-11-20T09:58:00.000Z',
      ingestedAt: '2026-11-20T10:00:00.000Z',
      submitterEmail: 'sara@example.com',
      submitterDiscordId: null,
      eventPersonId: 'b7c1a1b2-0000-4000-8000-000000000004',
      isCurrent: true,
      unlinkedReason: null,
      person: null,
      eventPerson: null,
      answers: [
        {
          id: 'a1',
          fieldKey: 'name',
          label: 'Your name',
          type: 'short_text',
          value: 'Sara B.',
        },
      ],
      history: [
        {
          id: '5d2e1c3b-0000-4000-8000-000000000002',
          receivedAt: '2026-11-20T09:58:00.000Z',
          isCurrent: true,
          mcidSubmissionId: 'mcid-1',
        },
      ],
      createdAt: '2026-11-20T09:58:00.000Z',
      updatedAt: '2026-11-20T09:58:00.000Z',
    })

    expect(detail.receivedAt).toEqual(new Date('2026-11-20T09:58:00.000Z'))
    expect(detail.answers).toEqual([
      {
        id: 'a1',
        fieldKey: 'name',
        label: 'Your name',
        type: 'short_text',
        value: 'Sara B.',
      },
    ])
    expect(detail.history[0]?.receivedAt).toEqual(
      new Date('2026-11-20T09:58:00.000Z'),
    )
  })
})

describe('toResponsesError', () => {
  const fallback = 'The responses could not be read.'

  it('words the statuses HR can meet', () => {
    expect(
      toResponsesError(new ApiError(0, 'Network'), fallback).message,
    ).toMatch(/cannot be reached/)
    expect(
      toResponsesError(new ApiError(401, 'Unauthorized'), fallback).message,
    ).toMatch(/session has ended/)
    expect(
      toResponsesError(new ApiError(403, 'Forbidden'), fallback).message,
    ).toMatch(/permission/)
    expect(
      toResponsesError(new ApiError(400, 'Bad request'), fallback).message,
    ).toMatch(/filters are not valid/)
  })

  it('falls back for an unexpected status and an unknown error', () => {
    expect(
      toResponsesError(new ApiError(409, 'Conflict'), fallback).message,
    ).toBe(fallback)
    expect(toResponsesError(new Error('boom'), fallback).message).toBe(fallback)
  })
})
