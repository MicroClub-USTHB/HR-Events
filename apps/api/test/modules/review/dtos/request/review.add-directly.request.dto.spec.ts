import { ReviewAddDirectlyRequestSchema } from '@modules/review/dtos/request/review.add-directly.request.dto';

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
const workflowId = '1c1c9c7f-9f1f-4b64-9b54-3b6f4f3e0f22';
const teamId = '2d2d0d8a-0a2a-4c75-8c65-4c7a5a4f1a33';

describe('ReviewAddDirectlyRequestSchema', () => {
    it('accepts a valid body and trims the name', () => {
        expect(
            ReviewAddDirectlyRequestSchema.parse({
                eventId,
                workflowId,
                name: '  Aya Benali  ',
                email: 'AYA@club.dz',
            }),
        ).toEqual({
            eventId,
            workflowId,
            name: 'Aya Benali',
            email: 'AYA@club.dz',
        });
    });

    it('accepts the optional keys', () => {
        expect(
            ReviewAddDirectlyRequestSchema.safeParse({
                eventId,
                workflowId,
                name: 'Aya Benali',
                email: 'aya@club.dz',
                discordId: '412345678901234567',
                organization: 'MicroClub',
                teamId,
                reason: 'Walk-in',
            }).success,
        ).toBe(true);
    });

    it.each([
        ['missing email', { eventId, workflowId, name: 'Aya' }],
        [
            'malformed email',
            { eventId, workflowId, name: 'Aya', email: 'not-an-email' },
        ],
        ['blank name', { eventId, workflowId, name: '   ', email: 'a@b.dz' }],
        [
            'malformed discord id',
            {
                eventId,
                workflowId,
                name: 'Aya',
                email: 'a@b.dz',
                discordId: 'abc',
            },
        ],
        [
            'non-uuid workflow',
            { eventId, workflowId: 'nope', name: 'Aya', email: 'a@b.dz' },
        ],
    ])('rejects %s', (_label, body) => {
        expect(ReviewAddDirectlyRequestSchema.safeParse(body).success).toBe(
            false,
        );
    });
});
