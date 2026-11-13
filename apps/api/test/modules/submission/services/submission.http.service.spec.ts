import { describe, expect, it, vi } from 'vitest';
import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { SubmissionDomain } from '@modules/submission/domains/submission.domain';
import { SubmissionHttpService } from '@modules/submission/services/submission.http.service';
import { SubmissionUtil } from '@modules/submission/utils/submission.util';

describe('SubmissionHttpService', () => {
    const submissionDomain = {
        getListOffsetByStaff: vi.fn(),
        getOneById: vi.fn(),
        listSubmissions: vi.fn(),
        getSubmissionDetail: vi.fn(),
        create: vi.fn(),
        submitAnswers: vi.fn(),
        getStatusByFormId: vi.fn(),
        pullSubmissions: vi.fn(),
        importCsv: vi.fn(),
    };
    const paginationService = {
        offset: vi.fn(params => ({
            page: params.page ?? 1,
            pageSize: params.pageSize ?? 20,
            limit: params.pageSize ?? 20,
            offset: 0,
        })),
        toResponse: vi.fn((data, total, params) => ({
            data,
            total,
            page: params.page,
            pageSize: params.pageSize,
        })),
    };

    const service = new SubmissionHttpService(
        submissionDomain as unknown as SubmissionDomain,
        new SubmissionUtil(),
        paginationService as unknown as PaginationService,
    );

    const now = new Date();
    const fakeListItem = {
        id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        formId: '1b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        receivedAt: now,
        isCurrent: true,
        submitterEmail: 'user@example.com',
        submitterDiscordId: '123456789012345678',
        unlinkedReason: null,
        person: {
            id: 'p-1',
            name: 'User',
            email: 'user@example.com',
            discordId: '123456789012345678',
        },
        eventPerson: {
            id: 'ep-1',
            stageName: 'Screening',
            teamName: null,
        },
        preview: { name: 'User' },
        createdAt: now,
        updatedAt: now,
    };

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        submissionDomain.listSubmissions.mockResolvedValue({
            data: [fakeListItem],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            formId: '1b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [
                {
                    id: fakeListItem.id,
                    formId: fakeListItem.formId,
                    receivedAt: now.toISOString(),
                    isCurrent: true,
                    submitterEmail: 'user@example.com',
                    submitterDiscordId: '123456789012345678',
                    unlinkedReason: null,
                    person: fakeListItem.person,
                    eventPerson: fakeListItem.eventPerson,
                    preview: fakeListItem.preview,
                    createdAt: now.toISOString(),
                    updatedAt: now.toISOString(),
                },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });

    it('delegates getOneById to getSubmissionDetail and maps to DTO', async () => {
        const fakeDetail = {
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
        };
        submissionDomain.getSubmissionDetail.mockResolvedValue(fakeDetail);

        const result = await service.getOneById({ id: 'sub-1' });

        expect(submissionDomain.getSubmissionDetail).toHaveBeenCalledWith(
            'sub-1',
        );
        expect(result.data.id).toBe('sub-1');
        expect(result.data.answers[0].label).toBe('Full Name');
        expect(result.data.history[0].isCurrent).toBe(true);
    });

    it('delegates submitAnswers to domain and returns data envelope', async () => {
        submissionDomain.submitAnswers.mockResolvedValue({
            received: true,
        });

        const result = await service.submitAnswers(
            { slug: 'hackathon-2026' },
            { answers: { fullName: 'Alice' } },
        );

        expect(submissionDomain.submitAnswers).toHaveBeenCalledWith(
            'hackathon-2026',
            { fullName: 'Alice' },
        );
        expect(result).toEqual({
            data: { received: true },
        });
    });

    it('delegates getStatusByFormId to domain and returns data envelope', async () => {
        submissionDomain.getStatusByFormId.mockResolvedValue({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            waitingCount: 3,
            lastError: null,
            webhookInactive: false,
            lastPulledAt: null,
        });

        const result = await service.getStatusByFormId({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        expect(submissionDomain.getStatusByFormId).toHaveBeenCalledWith(
            '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        );
        expect(result).toEqual({
            data: {
                formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
                waitingCount: 3,
                lastError: null,
                webhookInactive: false,
                lastPulledAt: null,
            },
        });
    });

    it('delegates pullSubmissions to domain and returns data envelope', async () => {
        const pullResponse = {
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            newSubmissions: 5,
            skipped: 1,
            unlinked: 0,
            lastPulledAt: now,
        };
        submissionDomain.pullSubmissions.mockResolvedValue(pullResponse);

        const result = await service.pullSubmissions({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        expect(submissionDomain.pullSubmissions).toHaveBeenCalledWith(
            '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        );
        expect(result).toEqual({
            data: { ...pullResponse, lastPulledAt: now.toISOString() },
        });
    });

    it('delegates importCsv to domain and returns data envelope', async () => {
        const pullResponse = {
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            newSubmissions: 2,
            skipped: 0,
            unlinked: 0,
            lastPulledAt: now,
        };
        submissionDomain.importCsv.mockResolvedValue(pullResponse);

        const buffer = Buffer.from('id,name,email\n1,Alice,alice@example.com');
        const result = await service.importCsv(
            { formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11' },
            buffer,
        );

        expect(submissionDomain.importCsv).toHaveBeenCalledWith(
            '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            buffer,
            undefined,
        );
        expect(result).toEqual({
            data: { ...pullResponse, lastPulledAt: now.toISOString() },
        });
    });
});
