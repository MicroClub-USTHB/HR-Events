import { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionNotFoundException } from '@modules/submission/exceptions/submission.not-found.exception';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import type { SubmissionRepository } from '@modules/submission/repositories/submission.repository';

const submission: ISubmission = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('SubmissionDomain', () => {
    const submissionRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new SubmissionDomain(
        submissionRepository as unknown as SubmissionRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the submission when it exists', async () => {
        submissionRepository.findOneById.mockResolvedValue(submission);

        await expect(domain.getOneById(submission.id)).resolves.toBe(
            submission,
        );
    });

    it('throws SubmissionNotFoundException when the submission is missing', async () => {
        submissionRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(submission.id)).rejects.toBeInstanceOf(
            SubmissionNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        submissionRepository.create.mockResolvedValue(submission);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(
            submission,
        );
    });
});
