import { Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { AppGeneralFilter } from '@app/filters/app.general.filter';
import { DrizzleQueryError } from 'drizzle-orm/errors';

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

describe('AppGeneralFilter', () => {
    it('answers 500 and never leaks the cause', () => {
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppGeneralFilter().catch(new Error('secret detail'), host);

        expect(status).toHaveBeenCalledWith(500);
        expect(JSON.stringify(json.mock.calls[0])).not.toContain(
            'secret detail',
        );
    });

    it('logs the error class and Postgres code, never personal data', () => {
        const error = vi
            .spyOn(Logger.prototype, 'error')
            .mockImplementation(() => undefined);
        error.mockClear();
        const status = vi.fn().mockReturnValue({ json: vi.fn() });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppGeneralFilter().catch(failedInsert(), host);

        const output = logged(error);
        expect(output).toContain('DrizzleQueryError');
        expect(output).toContain('23505 persons_email_unique');
        expect(output).not.toContain('Amina');
        expect(output).not.toContain('amina@example.com');
    });
});
