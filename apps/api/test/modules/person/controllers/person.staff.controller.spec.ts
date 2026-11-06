import { HttpStatus } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import { PersonStaffController } from '@modules/person/controllers/person.staff.controller';

const handlers = [
    'listEventPersons',
    'getEventPerson',
    'updateEventPerson',
    'assignTeam',
    'listPersonTypes',
    'getPersonType',
    'createPersonType',
    'updatePersonType',
    'archivePersonType',
] as const;
const eventPersonWriteHandlers = ['updateEventPerson', 'assignTeam'] as const;
const eventPersonReadHandlers = ['listEventPersons', 'getEventPerson'] as const;
const personTypeWriteHandlers = [
    'createPersonType',
    'updatePersonType',
    'archivePersonType',
] as const;
const personTypeReadHandlers = ['listPersonTypes', 'getPersonType'] as const;

function pipesOf(handler: (typeof handlers)[number]): PipeTransform[] {
    const args = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        PersonStaffController,
        handler,
    ) as Record<string, { pipes: PipeTransform[] }>;

    return Object.values(args).flatMap(arg => arg.pipes);
}

describe('PersonStaffController', () => {
    it.each(handlers)('answers 400 for invalid input on %s', handler => {
        const pipes = pipesOf(handler);
        expect(pipes.length).toBeGreaterThan(0);

        for (const pipe of pipes) {
            let caught: unknown;
            try {
                pipe.transform(
                    { id: 'not-a-uuid', name: '', page: 'x' },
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

    it.each(eventPersonWriteHandlers)(
        'requires events.create on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequirePermissionMetaKey,
                    PersonStaffController.prototype[handler],
                ),
            ).toBe('events.create');
        },
    );

    it.each(eventPersonReadHandlers)(
        'lets any dashboard permission read on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    PersonStaffController.prototype[handler],
                ),
            ).toEqual([...DashboardEventPermissions]);
        },
    );

    it.each(personTypeWriteHandlers)(
        'requires events.create on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequirePermissionMetaKey,
                    PersonStaffController.prototype[handler],
                ),
            ).toBe('events.create');
        },
    );

    it.each(personTypeReadHandlers)(
        'lets any dashboard permission read on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    PersonStaffController.prototype[handler],
                ),
            ).toEqual([...DashboardEventPermissions]);
        },
    );
});
