import { HttpStatus } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';
import { PATH_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { RequestValidationException } from '@common/request/exceptions/request.validation.exception';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import {
    PersonStaffController,
    PersonTypeStaffController,
} from '@modules/person/controllers/person.staff.controller';

const handlers = [
    'listEventPersons',
    'getEventPerson',
    'updateEventPerson',
    'assignTeam',
    'listMismatches',
    'resolveMismatch',
    'dismissMismatch',
] as const;
const personTypeHandlers = [
    'listPersonTypes',
    'getPersonType',
    'createPersonType',
    'updatePersonType',
    'archivePersonType',
] as const;
const eventPersonWriteHandlers = [
    'updateEventPerson',
    'assignTeam',
    'resolveMismatch',
    'dismissMismatch',
] as const;
const eventPersonReadHandlers = [
    'listEventPersons',
    'getEventPerson',
    'listMismatches',
] as const;
const personTypeWriteHandlers = [
    'createPersonType',
    'updatePersonType',
    'archivePersonType',
] as const;
const personTypeReadHandlers = ['listPersonTypes', 'getPersonType'] as const;

function pipesOf(
    controller: typeof PersonStaffController | typeof PersonTypeStaffController,
    handler: string,
): PipeTransform[] {
    const args = Reflect.getMetadata(
        ROUTE_ARGS_METADATA,
        controller,
        handler,
    ) as Record<string, { pipes: PipeTransform[] }>;

    return Object.values(args).flatMap(arg => arg.pipes);
}

function expectBadRequestOn(pipes: PipeTransform[]): void {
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
}

describe('PersonStaffController', () => {
    it('serves the event persons under /person', () => {
        expect(Reflect.getMetadata(PATH_METADATA, PersonStaffController)).toBe(
            '/person',
        );
    });

    it.each(handlers)('answers 400 for invalid input on %s', handler => {
        expectBadRequestOn(pipesOf(PersonStaffController, handler));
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
        'lets only create, review or read see persons on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequireAnyPermissionMetaKey,
                    PersonStaffController.prototype[handler],
                ),
            ).toEqual([
                'events.create',
                'events.review',
                'events.responses.read',
            ]);
        },
    );
});

describe('PersonTypeStaffController', () => {
    // Same URLs as before the persons module: the web's person-type screens call /person-type.
    it('serves the person types under /person-type', () => {
        expect(
            Reflect.getMetadata(PATH_METADATA, PersonTypeStaffController),
        ).toBe('/person-type');
    });

    it.each(personTypeHandlers)(
        'answers 400 for invalid input on %s',
        handler => {
            expectBadRequestOn(pipesOf(PersonTypeStaffController, handler));
        },
    );

    it.each(personTypeWriteHandlers)(
        'requires events.create on %s',
        handler => {
            expect(
                Reflect.getMetadata(
                    AuthRequirePermissionMetaKey,
                    PersonTypeStaffController.prototype[handler],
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
                    PersonTypeStaffController.prototype[handler],
                ),
            ).toEqual([...DashboardEventPermissions]);
        },
    );
});
