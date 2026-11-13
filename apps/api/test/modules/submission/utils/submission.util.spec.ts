import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';

describe('SubmissionUtil', () => {
    it('maps a row to its wire DTO', () => {
        const now = new Date();
        const submission: ISubmission = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            formId: '1b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            mcidSubmissionId: 'mcid-123',
            clientRef: 'ref-456',
            receivedAt: now,
            ingestedAt: now,
            submitterEmail: 'user@example.com',
            submitterDiscordId: '123456789012345678',
            eventPersonId: '2b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            isCurrent: true,
            unlinkedReason: null,
            createdAt: now,
            updatedAt: now,
        };

        expect(new SubmissionUtil().mapDto(submission)).toEqual({
            id: submission.id,
            formId: submission.formId,
            mcidSubmissionId: submission.mcidSubmissionId,
            clientRef: submission.clientRef,
            receivedAt: now.toISOString(),
            ingestedAt: now.toISOString(),
            submitterEmail: 'user@example.com',
            submitterDiscordId: '123456789012345678',
            eventPersonId: '2b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            isCurrent: true,
            unlinkedReason: null,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
        });
    });
});
