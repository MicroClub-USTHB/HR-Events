import { HttpStatus } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
} from '@modules/auth/constants/auth.constant';
import { EmailStaffController } from '@modules/email/controllers/email.staff.controller';

const handlers = [
    'list',
    'get',
    'create',
    'update',
    'delete',
    'preview',
] as const;

function pipesOf(handler: (typeof handlers)[number]): PipeTransform[] {
    const args = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        EmailStaffController,
        handler,
    ) as Record<string, { pipes: PipeTransform[] }>;

    return Object.values(args).flatMap(arg => arg.pipes);
}

describe('EmailStaffController', () => {
    it.each(handlers)('answers 400 for invalid input on %s', handler => {
        const pipes = pipesOf(handler);
        expect(pipes.length).toBeGreaterThan(0);

        for (const pipe of pipes) {
            let caught: unknown;
            try {
                pipe.transform(
                    { id: 'not-a-uuid', eventId: 'x', kind: 'x', subject: '' },
                    { type: 'body' },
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

    it.each(['create', 'update', 'delete'] as const)(
        'requires events.create on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequirePermissionMetaKey,
                    EmailStaffController.prototype[handler],
                ),
            ).toBe('events.create');
        },
    );

    it.each(['list', 'get', 'preview'] as const)(
        'accepts events.create or events.email.send on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    EmailStaffController.prototype[handler],
                ),
            ).toEqual(['events.create', 'events.email.send']);
        },
    );
});
