import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { ReviewDomain } from '@modules/review/domains/review.domain';
import type { IReview } from '@modules/review/interfaces/review.interface';
import { ReviewHttpService } from '@modules/review/services/review.http.service';
import { ReviewUtil } from '@modules/review/utils/review.util';

describe('ReviewHttpService', () => {
    const reviewDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new ReviewHttpService(
        reviewDomain as unknown as ReviewDomain,
        new ReviewUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const review = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IReview;
        reviewDomain.getListOffsetByStaff.mockResolvedValue({
            data: [review],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: review.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
