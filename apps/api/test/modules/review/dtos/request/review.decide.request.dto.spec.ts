import { ReviewDecideRequestSchema } from '@modules/review/dtos/request/review.decide.request.dto';

const eventPersonId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const submissionId = '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22';
const targetStageId = '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33';

describe('ReviewDecideRequestSchema', () => {
    it('accepts a decision addressed by event person and trims the reason', () => {
        expect(
            ReviewDecideRequestSchema.parse({
                eventPersonId,
                outcome: 'accepted',
                reason: '  Complete form  ',
            }),
        ).toEqual({
            eventPersonId,
            outcome: 'accepted',
            reason: 'Complete form',
        });
    });

    it('accepts a decision addressed by submission', () => {
        expect(
            ReviewDecideRequestSchema.parse({
                submissionId,
                outcome: 'waitlisted',
            }),
        ).toEqual({ submissionId, outcome: 'waitlisted' });
    });

    it('accepts a nullable target stage', () => {
        expect(
            ReviewDecideRequestSchema.parse({
                eventPersonId,
                outcome: 'rejected',
                reason: 'Not this time',
                targetStageId,
            }),
        ).toEqual({
            eventPersonId,
            outcome: 'rejected',
            reason: 'Not this time',
            targetStageId,
        });
    });

    it.each([
        ['neither key', { outcome: 'accepted' }],
        ['both keys', { eventPersonId, submissionId, outcome: 'accepted' }],
        ['unknown outcome', { eventPersonId, outcome: 'maybe' }],
        [
            'non-uuid event person',
            { eventPersonId: 'nope', outcome: 'accepted' },
        ],
        [
            'reason over 1000 characters',
            {
                eventPersonId,
                outcome: 'rejected',
                reason: 'x'.repeat(1001),
            },
        ],
    ])('rejects %s', (_label, body) => {
        expect(ReviewDecideRequestSchema.safeParse(body).success).toBe(false);
    });

    it('accepts a reason of exactly 1000 characters', () => {
        expect(
            ReviewDecideRequestSchema.safeParse({
                eventPersonId,
                outcome: 'rejected',
                reason: 'x'.repeat(1000),
            }).success,
        ).toBe(true);
    });
});
