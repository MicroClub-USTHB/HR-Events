import { ReviewReasonRequiredException } from '@modules/review/exceptions/review.reason-required.exception';
import type {
    IReviewDecision,
    IReviewDecisionResolved,
} from '@modules/review/interfaces/review.interface';
import { ReviewUtil } from '@modules/review/utils/review.util';

const decision: IReviewDecision = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    eventId: '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22',
    eventPersonId: '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33',
    submissionId: null,
    outcome: 'rejected',
    reason: 'Incomplete form',
    source: 'review',
    decidedBy: '412345678901234567',
    decidedAt: new Date('2026-12-01T00:00:00Z'),
};

describe('ReviewUtil', () => {
    const util = new ReviewUtil();

    it('maps a row to its wire DTO with the decision id and ISO date', () => {
        expect(util.mapDto(decision)).toEqual({
            decisionId: decision.id,
            eventId: decision.eventId,
            eventPersonId: decision.eventPersonId,
            submissionId: null,
            outcome: 'rejected',
            reason: 'Incomplete form',
            source: 'review',
            decidedBy: '412345678901234567',
            decidedAt: '2026-12-01T00:00:00.000Z',
        });
    });

    it('maps a resolved decision with the stage it landed at', () => {
        const resolved: IReviewDecisionResolved = {
            ...decision,
            stageId: '3e3e1e9b-1b3b-4d86-1d76-5d8b6b5a2b44',
        };

        expect(util.mapDecideDto(resolved)).toEqual({
            ...util.mapDto(decision),
            stageId: resolved.stageId,
        });
    });

    it('maps a typed failure to the bulk error envelope', () => {
        expect(util.mapError(new ReviewReasonRequiredException())).toEqual({
            module: 'review',
            statusCode: 51700,
            statusCodeKey: 'reasonRequired',
            httpStatus: 400,
            message: 'A reason is required to reject',
        });
    });
});
