import { describe, expect, it } from 'vitest'
import { EnumReviewStatusCodeError } from '@hr-event/contracts'
import type {
  EventPersonDto,
  ReviewBulkResultDto,
  ReviewDecideBulkRequestDto,
  ReviewDecisionDto,
} from '@hr-event/contracts'
import {
  toBulkSummary,
  toReviewDecision,
  toReviewError,
  toReviewQueueItem,
  toSubmissionAnswer,
} from '@/features/review/api/mappers'
import { ApiError } from '@/shared/types'

describe('review mappers', () => {
  describe('toSubmissionAnswer', () => {
    it.each([
      [null, '—'],
      ['', '—'],
      [['a', 'b'], 'a, b'],
      [true, 'Yes'],
      [false, 'No'],
      [3, '3'],
      [{ x: 1 }, '{"x":1}'],
    ])('words %j as %s', (value, expected) => {
      expect(
        toSubmissionAnswer({
          id: 'a1',
          fieldKey: 'k',
          label: 'Label',
          type: 'text',
          value,
        }),
      ).toEqual({ id: 'a1', label: 'Label', value: expected })
    })
  })

  describe('toReviewDecision', () => {
    it('maps wire decision DTO to domain model with Date', () => {
      const dto: ReviewDecisionDto = {
        decisionId: 'dec-1',
        eventId: 'event-1',
        eventPersonId: 'ep-1',
        submissionId: 'sub-1',
        outcome: 'accepted',
        reason: 'Strong background',
        source: 'review',
        decidedBy: '123456789012345678',
        decidedAt: '2026-11-20T14:00:00.000Z',
      }

      const domain = toReviewDecision(dto)
      expect(domain).toEqual({
        id: 'dec-1',
        eventId: 'event-1',
        eventPersonId: 'ep-1',
        submissionId: 'sub-1',
        outcome: 'accepted',
        reason: 'Strong background',
        source: 'review',
        decidedBy: '123456789012345678',
        decidedAt: new Date('2026-11-20T14:00:00.000Z'),
      })
    })
  })

  describe('toReviewQueueItem', () => {
    it('maps wire event person DTO to domain model', () => {
      const dto: EventPersonDto = {
        eventPersonId: 'ep-1',
        personId: 'p-1',
        eventId: 'event-1',
        typeId: 'type-1',
        workflowId: 'wf-1',
        stageId: 'stage-1',
        teamId: 'team-1',
        teamTypedName: null,
        sourceSubmissionId: 'sub-1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        discordId: '123456789012345678',
        organization: 'MicroClub',
        phone: '0555123456',
        hasUnresolvedMismatch: true,
        addedBy: null,
      }

      const domain = toReviewQueueItem(dto)
      expect(domain).toEqual({
        id: 'ep-1',
        personId: 'p-1',
        eventId: 'event-1',
        typeId: 'type-1',
        workflowId: 'wf-1',
        stageId: 'stage-1',
        teamId: 'team-1',
        sourceSubmissionId: 'sub-1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        discordId: '123456789012345678',
        organization: 'MicroClub',
        phone: '0555123456',
        hasUnresolvedMismatch: true,
      })
    })
  })

  describe('toReviewError', () => {
    it('returns fallback message for non-ApiError', () => {
      expect(toReviewError(new Error('Unknown'))).toEqual({
        message: 'Something went wrong. Try again.',
        fields: {},
      })
    })

    it('handles network error (status 0)', () => {
      const error = new ApiError(0, 'Network Error')
      expect(toReviewError(error)).toEqual({
        message:
          'The server cannot be reached. Check your connection, then retry.',
        fields: {},
      })
    })

    it('handles 403 Forbidden', () => {
      const error = new ApiError(403, 'Forbidden')
      expect(toReviewError(error)).toEqual({
        message: 'You do not have permission to do this.',
        fields: {},
      })
    })

    it('handles 404 Not Found', () => {
      const error = new ApiError(404, 'Not Found')
      expect(toReviewError(error)).toEqual({
        message: 'The person, workflow, or stage no longer exists.',
        fields: {},
      })
    })

    it('handles 409 Conflict', () => {
      const error = new ApiError(409, 'Conflict')
      expect(toReviewError(error)).toEqual({
        message:
          'This action conflicts with the current state of the workflow or person.',
        fields: {},
      })
    })

    it('handles 503 Service Unavailable (MCID down)', () => {
      const error = new ApiError(503, 'Service Unavailable')
      expect(toReviewError(error)).toEqual({
        message:
          'The club directory cannot be reached right now. Try again in a moment.',
        fields: {},
      })
    })

    it('maps EnumReviewStatusCodeError.reasonRequired (51700)', () => {
      const error = new ApiError(400, 'Bad Request', {
        statusCode: EnumReviewStatusCodeError.reasonRequired,
      })
      expect(toReviewError(error)).toEqual({
        message: 'A reason is required when rejecting a person.',
        fields: { reason: 'A reason is required when rejecting a person.' },
      })
    })

    it('maps EnumReviewStatusCodeError.ambiguousTarget (51701)', () => {
      const error = new ApiError(409, 'Conflict', {
        statusCode: EnumReviewStatusCodeError.ambiguousTarget,
      })
      expect(toReviewError(error)).toEqual({
        message:
          'Multiple target stages exist for this outcome. Please select one.',
        fields: {
          targetStageId:
            'Multiple target stages exist for this outcome. Please select one.',
        },
      })
    })

    it('maps validation field errors on 400', () => {
      const error = new ApiError(400, 'Validation Failed', {
        errors: [
          { path: 'email', message: 'Invalid email' },
          { path: 'name', message: 'Name is too long' },
        ],
      })
      expect(toReviewError(error)).toEqual({
        message: 'Check the highlighted fields.',
        fields: {
          email: 'Invalid email',
          name: 'Name is too long',
        },
      })
    })
  })

  describe('toBulkSummary', () => {
    it('summarizes bulk results and identifies per-item errors', () => {
      const request: ReviewDecideBulkRequestDto = {
        items: [
          {
            eventPersonId: 'ep-1',
            outcome: 'accepted',
          },
          {
            eventPersonId: 'ep-2',
            outcome: 'rejected',
          },
        ],
      }

      const response: ReviewBulkResultDto = {
        results: [
          {
            ok: true,
            decision: {
              decisionId: 'dec-1',
              eventId: 'event-1',
              eventPersonId: 'ep-1',
              submissionId: null,
              outcome: 'accepted',
              reason: null,
              source: 'review',
              decidedBy: '123',
              decidedAt: '2026-11-20T14:00:00.000Z',
              stageId: 'stage-accepted',
            },
          },
          {
            ok: false,
            error: {
              module: 'review',
              statusCode: EnumReviewStatusCodeError.reasonRequired,
              statusCodeKey: 'reasonRequired',
              httpStatus: 400,
              message: 'Reason required',
            },
          },
        ],
      }

      const summary = toBulkSummary(request, response, {
        'ep-1': 'Alice',
        'ep-2': 'Bob',
      })

      expect(summary).toEqual({
        total: 2,
        succeeded: 1,
        failed: 1,
        items: [
          {
            id: 'ep-1',
            name: 'Alice',
            ok: true,
            outcome: 'accepted',
            error: undefined,
          },
          {
            id: 'ep-2',
            name: 'Bob',
            ok: false,
            outcome: 'rejected',
            error: 'A reason is required when rejecting.',
          },
        ],
      })
    })
  })
})
