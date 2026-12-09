import type { ArgumentsHost } from '@nestjs/common';
import { AppBaseExceptionFilter } from '@app/filters/app.base-exception.filter';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';
import { Logger } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';

const failedInsert = (): DrizzleQueryError =>
    new DrizzleQueryError(
        'insert into "persons" ("name", "email") values ($1, $2)',
        ['Amina Benali', 'amina@example.com'],
        Object.assign(
            new Error('duplicate key value violates unique constraint'),
            {
                code: '23505',
                constraint: 'persons_email_unique',
                detail: 'Key (email)=(amina@example.com) already exists.',
            },
        ),
    );

const logged = (spy: { mock: { calls: unknown[][] } }): string =>
    spy.mock.calls.flat().map(String).join('\n');

describe('AppBaseExceptionFilter', () => {
    it('maps a typed exception to its HTTP status and error envelope', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppBaseExceptionFilter().catch(new EventNotFoundException(), host);

        expect(status).toHaveBeenCalledWith(404);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                statusCode: 51000,
                statusCodeKey: 'notFound',
                module: 'event',
            }),
        );
    });

    it('logs the cause of a 500 without its personal data', () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        error.mockClear();
        const status = vi.fn().mockReturnValue({ json: vi.fn() });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppBaseExceptionFilter().catch(
            new AppUnknownException(failedInsert()),
            host,
        );

        const output = logged(error);
        expect(output).toContain('DrizzleQueryError');
        expect(output).not.toContain('Amina');
        expect(output).not.toContain('amina@example.com');
    });
});
