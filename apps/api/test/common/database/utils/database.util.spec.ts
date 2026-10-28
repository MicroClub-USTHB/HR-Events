import { DatabaseUtil } from '@common/database/utils/database.util';

describe('DatabaseUtil', () => {
    const util = new DatabaseUtil();

    it('recognises a PostgreSQL unique violation', () => {
        expect(util.isUniqueViolation({ code: '23505' })).toBe(true);
    });

    it('recognises a PostgreSQL foreign key violation', () => {
        expect(util.isForeignKeyViolation({ code: '23503' })).toBe(true);
        expect(util.isForeignKeyViolation({ code: '23001' })).toBe(true);
    });

    it('recognises a unique violation wrapped by the driver', () => {
        const error = { code: 'ERR', cause: { code: '23505' } };

        expect(util.isUniqueViolation(error)).toBe(true);
        expect(util.isForeignKeyViolation(error)).toBe(false);
    });

    it('recognises a foreign key violation wrapped in an Error', () => {
        const error = new Error('Failed query');
        (error as { cause?: unknown }).cause = { code: '23503' };

        expect(util.isUniqueViolation(error)).toBe(false);
        expect(util.isForeignKeyViolation(error)).toBe(true);
    });

    it('ignores a malformed cause', () => {
        expect(util.isUniqueViolation(null)).toBe(false);
        expect(util.isUniqueViolation({ cause: null })).toBe(false);
        expect(util.isUniqueViolation({ cause: {} })).toBe(false);
        expect(util.isUniqueViolation({ cause: 'boom' })).toBe(false);
        expect(util.isUniqueViolation({ cause: { code: 23505 } })).toBe(false);
        expect(util.isUniqueViolation({ cause: { code: '2350' } })).toBe(false);
        expect(util.isUniqueViolation({ cause: {} } as Error)).toBe(false);
        expect(util.isUniqueViolation(new Error('x'))).toBe(false);
        expect(util.isForeignKeyViolation({ cause: [] })).toBe(false);
    });

    it('ignores every other error', () => {
        expect(util.isUniqueViolation({ code: '23503' })).toBe(false);
        expect(util.isUniqueViolation(new Error('x'))).toBe(false);
        expect(util.isUniqueViolation(null)).toBe(false);
        expect(util.isForeignKeyViolation({ code: '23505' })).toBe(false);
        expect(util.isForeignKeyViolation(new Error('x'))).toBe(false);
        expect(util.isForeignKeyViolation(null)).toBe(false);
    });
});
