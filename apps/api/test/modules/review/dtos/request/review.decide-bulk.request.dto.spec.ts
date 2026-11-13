import { ReviewDecideBulkRequestSchema } from '@modules/review/dtos/request/review.decide-bulk.request.dto';

const eventPersonId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

function item(index: number): Record<string, unknown> {
    return {
        eventPersonId: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        outcome: 'accepted',
    };
}

describe('ReviewDecideBulkRequestSchema', () => {
    it('accepts a batch of decisions', () => {
        expect(
            ReviewDecideBulkRequestSchema.parse({
                items: [
                    { eventPersonId, outcome: 'accepted' },
                    { eventPersonId, outcome: 'rejected', reason: 'No' },
                ],
            }).items,
        ).toHaveLength(2);
    });

    it('rejects an empty batch', () => {
        expect(
            ReviewDecideBulkRequestSchema.safeParse({ items: [] }).success,
        ).toBe(false);
    });

    it('rejects a batch over 100 items', () => {
        const items = Array.from({ length: 101 }, (_, i) => item(i));

        expect(ReviewDecideBulkRequestSchema.safeParse({ items }).success).toBe(
            false,
        );
    });

    it('accepts a batch of exactly 100 items', () => {
        const items = Array.from({ length: 100 }, (_, i) => item(i));

        expect(ReviewDecideBulkRequestSchema.safeParse({ items }).success).toBe(
            true,
        );
    });

    it('rejects a batch whose item fails the single-decision rules', () => {
        expect(
            ReviewDecideBulkRequestSchema.safeParse({
                items: [{ eventPersonId, outcome: 'nope' }],
            }).success,
        ).toBe(false);
    });
});
