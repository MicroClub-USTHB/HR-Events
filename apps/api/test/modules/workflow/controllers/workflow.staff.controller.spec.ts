import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import { WorkflowStaffController } from '@modules/workflow/controllers/workflow.staff.controller';

describe('WorkflowStaffController', () => {
    it.each([
        'create',
        'update',
        'delete',
        'createStage',
        'updateStage',
        'reorderStages',
        'deleteStage',
    ] as const)('requires events.create on %s', handler => {
        expect(
            Reflect.getMetadata(
                AuthRequirePermissionMetaKey,
                WorkflowStaffController.prototype[handler],
            ),
        ).toBe('events.create');
    });

    it.each(['list', 'get'] as const)(
        'lets any dashboard permission read on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    WorkflowStaffController.prototype[handler],
                ),
            ).toEqual([...DashboardEventPermissions]);
        },
    );

    it('requires create, review or responses.read for history', () => {
        expect(
            Reflect.getMetadata(
                AuthRequireAnyPermissionMetaKey,
                WorkflowStaffController.prototype['history'],
            ),
        ).toEqual(['events.create', 'events.review', 'events.responses.read']);
    });
});
