import { describe, expect, it, vi } from 'vitest';
import { AuthRequirePermissionMetaKey } from '@modules/auth/constants/auth.constant';
import { SubmissionStaffController } from '@modules/submission/controllers/submission.staff.controller';
import type { SubmissionHttpService } from '@modules/submission/services/submission.http.service';

describe('SubmissionStaffController', () => {
    it.each([
        ['list', 'events.responses.read'],
        ['get', 'events.responses.read'],
        ['create', 'events.create'],
        ['getStatus', 'events.create'],
        ['pull', 'events.create'],
        ['importCsv', 'events.create'],
    ] as const)('requires %s on %s', (handler, permission) => {
        expect(
            Reflect.getMetadata(
                AuthRequirePermissionMetaKey,
                SubmissionStaffController.prototype[handler],
            ),
        ).toBe(permission);
    });

    it('delegates calls faithfully to SubmissionHttpService', async () => {
        const httpService = {
            getListOffsetByStaff: vi.fn().mockResolvedValue({
                data: [],
                total: 0,
                page: 1,
                pageSize: 20,
            }),
            getOneById: vi.fn().mockResolvedValue({ data: null }),
            create: vi.fn().mockResolvedValue({ data: null }),
            getStatusByFormId: vi.fn().mockResolvedValue({
                data: { waitingCount: 2, lastError: null },
            }),
            pullSubmissions: vi.fn().mockResolvedValue({
                data: {
                    formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
                    newSubmissions: 3,
                    skipped: 0,
                    unlinked: 0,
                    lastPulledAt: new Date().toISOString(),
                },
            }),
            importCsv: vi.fn().mockResolvedValue({
                data: {
                    formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
                    newSubmissions: 1,
                    skipped: 0,
                    unlinked: 0,
                    lastPulledAt: new Date().toISOString(),
                },
            }),
        };

        const controller = new SubmissionStaffController(
            httpService as unknown as SubmissionHttpService,
        );

        await controller.list({
            page: 1,
            pageSize: 20,
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });
        expect(httpService.getListOffsetByStaff).toHaveBeenCalledWith({
            page: 1,
            pageSize: 20,
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        await controller.get({ id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11' });
        expect(httpService.getOneById).toHaveBeenCalledWith({
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        const now = new Date();
        await controller.create({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            mcidSubmissionId: 'mcid-1',
            clientRef: 'ref-1',
            receivedAt: now,
            isCurrent: true,
        });
        expect(httpService.create).toHaveBeenCalledWith({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            mcidSubmissionId: 'mcid-1',
            clientRef: 'ref-1',
            receivedAt: now,
            isCurrent: true,
        });

        await controller.getStatus({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });
        expect(httpService.getStatusByFormId).toHaveBeenCalledWith({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        await controller.pull({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });
        expect(httpService.pullSubmissions).toHaveBeenCalledWith({
            formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
        });

        const file = { buffer: Buffer.from('id,name\n1,Alice') };
        await controller.importCsv(
            { formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11' },
            file,
            {},
        );
        expect(httpService.importCsv).toHaveBeenCalledWith(
            { formId: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11' },
            file.buffer,
            undefined,
        );
    });
});
