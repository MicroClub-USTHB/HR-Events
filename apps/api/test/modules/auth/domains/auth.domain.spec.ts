import type { ConfigService } from '@nestjs/config';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import { AuthInvalidStateException } from '@modules/auth/exceptions/auth.invalid-state.exception';
import { AuthNoDashboardAccessException } from '@modules/auth/exceptions/auth.no-dashboard-access.exception';
import { AuthSessionExpiredException } from '@modules/auth/exceptions/auth.session-expired.exception';

describe('AuthDomain', () => {
    let domain: AuthDomain;
    const testSecret = 'test_session_secret_0123456789abcdef0123456789abcdef';

    beforeEach(() => {
        const mockConfigService = {
            getOrThrow: vi.fn().mockReturnValue({
                sessionSecret: testSecret,
                sessionTtlSeconds: 3600,
                permissionCacheTtlSeconds: 60,
                webLoginRedirect: 'http://localhost:3000/dashboard',
            }),
        } as unknown as ConfigService;

        domain = new AuthDomain(mockConfigService);
    });

    describe('validateDashboardAccess', () => {
        it('allows member with at least one event permission', () => {
            expect(
                domain.validateDashboardAccess(['other.perm', 'events.create']),
            ).toBe(true);
            expect(domain.validateDashboardAccess(['events.checkin'])).toBe(
                true,
            );
        });

        it('throws AuthNoDashboardAccessException when member has no event permission', () => {
            expect(() =>
                domain.validateDashboardAccess(['unrelated.perm']),
            ).toThrow(AuthNoDashboardAccessException);
            expect(() => domain.validateDashboardAccess([])).toThrow(
                AuthNoDashboardAccessException,
            );
        });
    });

    describe('OAuth state', () => {
        it('creates and verifies a valid state', () => {
            const state = domain.createOAuthState();
            expect(() => domain.verifyOAuthState(state)).not.toThrow();
        });

        it('rejects malformed state', () => {
            expect(() => domain.verifyOAuthState('not-enough-parts')).toThrow(
                AuthInvalidStateException,
            );
        });

        it('rejects tampered state signature', () => {
            const state = domain.createOAuthState();
            const parts = state.split('.');
            parts[2] = '00'.repeat(32);
            expect(() => domain.verifyOAuthState(parts.join('.'))).toThrow(
                AuthInvalidStateException,
            );
        });

        it('rejects expired state', () => {
            const oldTimestamp = Math.floor(Date.now() / 1000) - 1000;
            // Generate valid signature for old timestamp
            const nonce = 'abcd1234efgh5678';
            const { createHmac } = require('node:crypto');
            const sig = createHmac('sha256', testSecret)
                .update(`${nonce}:${oldTimestamp}`)
                .digest('hex');
            const oldState = `${nonce}.${oldTimestamp}.${sig}`;

            expect(() => domain.verifyOAuthState(oldState, 600)).toThrow(
                AuthInvalidStateException,
            );
        });

        it('rejects invalid signature length or characters in constantTimeEqual', () => {
            const state = domain.createOAuthState();
            const parts = state.split('.');
            parts[2] = 'not-hex-and-too-short';
            expect(() => domain.verifyOAuthState(parts.join('.'))).toThrow(
                AuthInvalidStateException,
            );

            parts[2] = 'g'.repeat(64);
            expect(() => domain.verifyOAuthState(parts.join('.'))).toThrow(
                AuthInvalidStateException,
            );
        });
    });

    describe('OAuth cookie matching', () => {
        it('accepts matching cookie and query state', () => {
            expect(() =>
                domain.verifyOAuthCookieMatch('state_xyz', 'state_xyz'),
            ).not.toThrow();
        });

        it('rejects missing or mismatched cookie state', () => {
            expect(() =>
                domain.verifyOAuthCookieMatch(undefined, 'state_xyz'),
            ).toThrow(AuthInvalidStateException);

            expect(() =>
                domain.verifyOAuthCookieMatch('state_abc', 'state_xyz'),
            ).toThrow(AuthInvalidStateException);

            expect(() =>
                domain.verifyOAuthCookieMatch('state_xyz', undefined),
            ).toThrow(AuthInvalidStateException);
        });
    });

    describe('Session tokens', () => {
        it('creates and verifies a valid session token', () => {
            const now = Math.floor(Date.now() / 1000);
            const token = domain.createSessionToken({
                discordId: '123456789012345678',
                expiresAt: now + 3600,
                cachedCheckinGrant: true,
            });

            const payload = domain.verifySessionToken(token);
            expect(payload.discordId).toBe('123456789012345678');
            expect(payload.cachedCheckinGrant).toBe(true);
            expect(payload.expiresAt).toBe(now + 3600);
        });

        it('rejects tampered session signature', () => {
            const now = Math.floor(Date.now() / 1000);
            const token = domain.createSessionToken({
                discordId: '123456789012345678',
                expiresAt: now + 3600,
                cachedCheckinGrant: false,
            });

            const parts = token.split('.');
            parts[1] = 'ff'.repeat(32);
            expect(() => domain.verifySessionToken(parts.join('.'))).toThrow(
                AuthSessionExpiredException,
            );
        });

        it('rejects expired session token', () => {
            const past = Math.floor(Date.now() / 1000) - 10;
            const token = domain.createSessionToken({
                discordId: '123456789012345678',
                expiresAt: past,
                cachedCheckinGrant: false,
            });

            expect(() => domain.verifySessionToken(token)).toThrow(
                AuthSessionExpiredException,
            );
        });

        it('rejects malformed token format', () => {
            expect(() => domain.verifySessionToken('single-string')).toThrow(
                AuthSessionExpiredException,
            );
        });
    });
});
