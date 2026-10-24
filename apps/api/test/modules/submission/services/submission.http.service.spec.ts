import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';

describe('SubmissionHttpService', () => {
    const submissionDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new SubmissionHttpService(
        submissionDomain as unknown as SubmissionDomain,
        new SubmissionUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const submission = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as ISubmission;
        submissionDomain.getListOffsetByStaff.mockResolvedValue({
            data: [submission],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: submission.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
