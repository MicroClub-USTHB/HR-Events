import { ReviewReopenRequestSchema } from '@modules/review/dtos/request/review.reopen.request.dto';

const eventPersonId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

describe('ReviewReopenRequestSchema', () => {
    it('accepts people with or without a reason', () => {
        expect(
            ReviewReopenRequestSchema.parse({
                items: [{ eventPersonId }, { eventPersonId, reason: 'Oops' }],
            }).items,
        ).toHaveLength(2);
    });

    it('rejects an empty batch and a missing person', () => {
        expect(ReviewReopenRequestSchema.safeParse({ items: [] }).success).toBe(
            false,
        );
        expect(
            ReviewReopenRequestSchema.safeParse({ items: [{}] }).success,
        ).toBe(false);
    });
});
