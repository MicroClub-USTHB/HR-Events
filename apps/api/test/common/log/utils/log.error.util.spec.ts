import { DrizzleQueryError } from 'drizzle-orm/errors';
import { describeErrorForLog } from '@common/log/utils/log.error.util';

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

describe('describeErrorForLog', () => {
    it('names the error class and the Postgres code and constraint of its cause', () => {
        const output = describeErrorForLog(failedInsert());

        expect(output.split('\n')[0]).toBe(
            'DrizzleQueryError (23505 persons_email_unique)',
        );
    });

    it('reads the Postgres fields from the error itself when it carries them', () => {
        const error = Object.assign(new Error('duplicate key'), {
            code: '23505',
        });

        expect(describeErrorForLog(error).split('\n')[0]).toBe('Error (23505)');
    });

    it('never includes the message, query parameters or detail', () => {
        const output = describeErrorForLog(failedInsert());

        expect(output).not.toContain('Amina');
        expect(output).not.toContain('amina@example.com');
        expect(output).not.toContain('insert into');
        expect(output).not.toContain('duplicate key');
    });

    it('keeps the stack frames', () => {
        const error = new Error('secret detail');

        const lines = describeErrorForLog(error).split('\n');

        expect(lines[0]).toBe('Error');
        expect(lines.length).toBeGreaterThan(1);
        expect(
            lines.slice(1).every(line => line.trim().startsWith('at ')),
        ).toBe(true);
    });

    it('names only the class of an error without a stack or Postgres fields', () => {
        const error = new TypeError('secret detail');
        error.stack = undefined;

        expect(describeErrorForLog(error)).toBe('TypeError');
    });

    it('logs only the type of a thrown value that is not an Error', () => {
        expect(describeErrorForLog('amina@example.com')).toBe('string');
        expect(describeErrorForLog({ email: 'amina@example.com' })).toBe(
            'object',
        );
    });
});
