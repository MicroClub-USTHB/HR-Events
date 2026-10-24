import { DatabaseUtil } from '@common/database/utils/database.util';

describe('DatabaseUtil', () => {
    const util = new DatabaseUtil();

    it('recognises a PostgreSQL unique violation', () => {
        expect(util.isUniqueViolation({ code: '23505' })).toBe(true);
    });

    it('ignores every other error', () => {
        expect(util.isUniqueViolation({ code: '23503' })).toBe(false);
        expect(util.isUniqueViolation(new Error('x'))).toBe(false);
        expect(util.isUniqueViolation(null)).toBe(false);
    });
});
