import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import { WorkflowStaffController } from '@modules/workflow/controllers/workflow.staff.controller';

describe('WorkflowStaffController', () => {
    it.each([
        'create',
        'seedDefaults',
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

    it.each(['list', 'get', 'history'] as const)(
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
});
