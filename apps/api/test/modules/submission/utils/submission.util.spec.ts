import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';

describe('SubmissionUtil', () => {
    it('maps a row to its wire DTO', () => {
        const submission = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as ISubmission;

        expect(new SubmissionUtil().mapDto(submission)).toEqual({
            id: submission.id,
            name: 'Example',
        });
    });
});
