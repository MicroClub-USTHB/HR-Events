import { HttpStatus } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import { TeamStaffController } from '@modules/team/controllers/team.staff.controller';

const handlers = [
    'list',
    'get',
    'create',
    'update',
    'archive',
    'approve',
    'listComments',
    'createComment',
    'deleteComment',
] as const;

function pipesOf(handler: (typeof handlers)[number]): PipeTransform[] {
    const args = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        TeamStaffController,
        handler,
    ) as Record<string, { pipes: PipeTransform[] }>;

    return Object.values(args).flatMap(arg => arg.pipes);
}

describe('TeamStaffController', () => {
    it.each(handlers)('answers 400 for invalid input on %s', handler => {
        const pipes = pipesOf(handler);
        expect(pipes.length).toBeGreaterThan(0);

        for (const pipe of pipes) {
            let caught: unknown;
            try {
                pipe.transform(
                    {
                        id: 'not-a-uuid',
                        name: '',
                        eventId: 'not-a-uuid',
                        page: 'x',
                    },
                    {
                        type: 'body',
                    },
                );
            } catch (error) {
                caught = error;
            }

            expect(caught).toBeInstanceOf(RequestValidationException);
            expect((caught as RequestValidationException).httpStatus).toBe(
                HttpStatus.BAD_REQUEST,
            );
        }
    });

    it.each([
        'create',
        'update',
        'archive',
        'approve',
        'deleteComment',
    ] as const)('requires events.create on %s', handler => {
        expect(
            Reflect.getMetadata(
                AuthRequirePermissionMetaKey,
                TeamStaffController.prototype[handler],
            ),
        ).toBe('events.create');
    });

    it.each(['list', 'get'] as const)(
        'lets any dashboard permission read on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    TeamStaffController.prototype[handler],
                ),
            ).toEqual([...DashboardEventPermissions]);
        },
    );

    it.each(['listComments', 'createComment'] as const)(
        'keeps the internal notes to HR and reviewers on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    TeamStaffController.prototype[handler],
                ),
            ).toEqual(['events.create', 'events.review']);
        },
    );
});
