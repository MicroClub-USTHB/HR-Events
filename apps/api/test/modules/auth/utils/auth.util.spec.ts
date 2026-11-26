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

    describe('permission cache', () => {
        it('stores, retrieves and expires cached permissions', () => {
            util.setCachedPermissions('user_1', ['events.create'], 1000);
            expect(util.getCachedPermissions('user_1')).toEqual([
                'events.create',
            ]);

            util.clearPermissionCache('user_1');
            expect(util.getCachedPermissions('user_1')).toBeNull();
        });

        it('returns null for non-existent or expired cache entry', () => {
            expect(util.getCachedPermissions('non_existent')).toBeNull();

            util.setCachedPermissions('expired_user', ['events.checkin'], -10);
            expect(util.getCachedPermissions('expired_user')).toBeNull();
        });
    });
});
