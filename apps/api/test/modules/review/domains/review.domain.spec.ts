import { ReviewDomain } from '@modules/review/domains/review.domain';
import { ReviewNotFoundException } from '@modules/review/exceptions/review.not-found.exception';
import type { IReview } from '@modules/review/interfaces/review.interface';
import type { ReviewRepository } from '@modules/review/repositories/review.repository';

const review: IReview = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('ReviewDomain', () => {
    const reviewRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new ReviewDomain(
        reviewRepository as unknown as ReviewRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the review when it exists', async () => {
        reviewRepository.findOneById.mockResolvedValue(review);

        await expect(domain.getOneById(review.id)).resolves.toBe(review);
    });

    it('throws ReviewNotFoundException when the review is missing', async () => {
        reviewRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(review.id)).rejects.toBeInstanceOf(
            ReviewNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        reviewRepository.create.mockResolvedValue(review);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(review);
    });
});
