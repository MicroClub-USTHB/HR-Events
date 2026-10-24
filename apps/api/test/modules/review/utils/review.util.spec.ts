import type { IReview } from '@modules/review/interfaces/review.interface';
import { ReviewUtil } from '@modules/review/utils/review.util';

describe('ReviewUtil', () => {
    it('maps a row to its wire DTO', () => {
        const review = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IReview;

        expect(new ReviewUtil().mapDto(review)).toEqual({
            id: review.id,
            name: 'Example',
        });
    });
});
