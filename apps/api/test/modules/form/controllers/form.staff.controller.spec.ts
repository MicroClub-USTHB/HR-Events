import { describe, expect, it, vi } from 'vitest';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import { FormStaffController } from '@modules/form/controllers/form.staff.controller';
import type { FormHttpService } from '@modules/form/services/form.http.service';

describe('FormStaffController', () => {
    it.each([
        'create',
        'update',
        'archive',
        'createField',
        'updateField',
        'reorderFields',
        'deleteField',
        'open',
        'close',
        'linkWebhook',
        'syncWebhook',
    ] as const)('requires events.create on %s', handler => {
        expect(
            Reflect.getMetadata(
                AuthRequirePermissionMetaKey,
                FormStaffController.prototype[handler],
            ),
        ).toBe('events.create');
    });

    it.each(['list', 'get'] as const)(
        'lets any dashboard permission read on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    FormStaffController.prototype[handler],
                ),
            ).toEqual([...DashboardEventPermissions]);
        },
    );

    it('delegates calls faithfully to FormHttpService', async () => {
        const httpService = {
            getListOffsetByStaff: vi.fn().mockResolvedValue({
                data: [],
                total: 0,
                page: 1,
                pageSize: 20,
            }),
            getOneById: vi.fn().mockResolvedValue({ data: {} }),
            create: vi.fn().mockResolvedValue({ data: {} }),
            update: vi.fn().mockResolvedValue({ data: {} }),
            archive: vi.fn().mockResolvedValue({ data: {} }),
            createField: vi.fn().mockResolvedValue({ data: {} }),
            updateField: vi.fn().mockResolvedValue({ data: {} }),
            reorderFields: vi.fn().mockResolvedValue({ data: [] }),
            deleteField: vi.fn().mockResolvedValue({ data: { success: true } }),
            open: vi.fn().mockResolvedValue({ data: {} }),
            close: vi.fn().mockResolvedValue({ data: {} }),
            linkWebhook: vi.fn().mockResolvedValue({ data: {} }),
            syncWebhook: vi.fn().mockResolvedValue({ data: {} }),
        };

        const controller = new FormStaffController(
            httpService as unknown as FormHttpService,
        );

        await controller.get({ id: '11111111-1111-1111-1111-111111111111' });
        expect(httpService.getOneById).toHaveBeenCalledWith({
            id: '11111111-1111-1111-1111-111111111111',
        });

        await controller.open({ id: '11111111-1111-1111-1111-111111111111' });
        expect(httpService.open).toHaveBeenCalledWith({
            id: '11111111-1111-1111-1111-111111111111',
        });

        await controller.close({ id: '11111111-1111-1111-1111-111111111111' });
        expect(httpService.close).toHaveBeenCalledWith({
            id: '11111111-1111-1111-1111-111111111111',
        });
    });
});
