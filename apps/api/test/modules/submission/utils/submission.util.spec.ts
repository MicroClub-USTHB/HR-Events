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

    it('maps list item result to wire DTO', () => {
        const now = new Date();
        const util = new SubmissionUtil();
        const dto = util.mapListItemDto({
            id: 'sub-1',
            formId: 'form-1',
            receivedAt: now,
            isCurrent: true,
            submitterEmail: 'sara@example.com',
            submitterDiscordId: '123456',
            unlinkedReason: null,
            person: {
                id: 'p-1',
                name: 'Sara B.',
                email: 'sara@example.com',
                discordId: '123456',
            },
            eventPerson: {
                id: 'ep-1',
                stageName: 'Screening',
                teamName: 'Les Codeurs',
            },
            preview: { name: 'Sara B.', team: 'Les Codeurs' },
            createdAt: now,
            updatedAt: now,
        });

        expect(dto).toEqual({
            id: 'sub-1',
            formId: 'form-1',
            receivedAt: now.toISOString(),
            isCurrent: true,
            submitterEmail: 'sara@example.com',
            submitterDiscordId: '123456',
            unlinkedReason: null,
            person: {
                id: 'p-1',
                name: 'Sara B.',
                email: 'sara@example.com',
                discordId: '123456',
            },
            eventPerson: {
                id: 'ep-1',
                stageName: 'Screening',
                teamName: 'Les Codeurs',
            },
            preview: { name: 'Sara B.', team: 'Les Codeurs' },
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
        });
    });

    it('maps detail result to wire DTO', () => {
        const now = new Date();
        const util = new SubmissionUtil();
        const dto = util.mapDetailDto({
            id: 'sub-1',
            formId: 'form-1',
            mcidSubmissionId: 'mcid-1',
            clientRef: 'ref-1',
            receivedAt: now,
            ingestedAt: now,
            submitterEmail: 'sara@example.com',
            submitterDiscordId: null,
            eventPersonId: 'ep-1',
            isCurrent: true,
            unlinkedReason: null,
            person: {
                id: 'p-1',
                name: 'Sara B.',
                email: 'sara@example.com',
                discordId: null,
            },
            eventPerson: {
                id: 'ep-1',
                stageId: 'st-1',
                stageName: 'Screening',
                teamId: null,
                teamName: null,
            },
            answers: [
                {
                    id: 'ans-1',
                    fieldKey: 'name',
                    label: 'Full Name',
                    type: 'short_text',
                    value: 'Sara B.',
                },
            ],
            history: [
                {
                    id: 'sub-1',
                    receivedAt: now,
                    isCurrent: true,
                    mcidSubmissionId: 'mcid-1',
                },
            ],
            createdAt: now,
            updatedAt: now,
        });

        expect(dto.id).toBe('sub-1');
        expect(dto.answers[0].label).toBe('Full Name');
        expect(dto.history[0].isCurrent).toBe(true);
    });
});
