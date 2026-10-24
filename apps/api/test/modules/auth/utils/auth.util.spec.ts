import { AuthUtil } from '@modules/auth/utils/auth.util';

describe('AuthUtil', () => {
    const util = new AuthUtil();

    it('parses raw cookie header into key-value map', () => {
        const header = 'hr_session=abc.123; theme=dark; encoded=hello%20world';
        const parsed = util.parseCookies(header);
        expect(parsed.hr_session).toBe('abc.123');
        expect(parsed.theme).toBe('dark');
        expect(parsed.encoded).toBe('hello world');
    });

    it('handles undefined or empty cookie headers', () => {
        expect(util.parseCookies(undefined)).toEqual({});
        expect(util.parseCookies('')).toEqual({});
    });
});
