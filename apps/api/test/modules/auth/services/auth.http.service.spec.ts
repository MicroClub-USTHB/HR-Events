import type { ConfigService } from '@nestjs/config';
import type { McidAuthService } from '@common/mcid/services/mcid.auth.service';
import type { McidMemberService } from '@common/mcid/services/mcid.member.service';
import type { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import type { AuthDomain } from '@modules/auth/domains/auth.domain';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

describe('AuthHttpService', () => {
    let service: AuthHttpService;
    let authDomain: {
        createOAuthState: ReturnType<typeof vi.fn>;
        verifyOAuthState: ReturnType<typeof vi.fn>;
        verifyOAuthCookieMatch: ReturnType<typeof vi.fn>;
        hasDashboardAccess: ReturnType<typeof vi.fn>;
        createSessionToken: ReturnType<typeof vi.fn>;
    };
    let authUtil: {
        parseCookies: ReturnType<typeof vi.fn>;
        getCachedPermissions: ReturnType<typeof vi.fn>;
        setCachedPermissions: ReturnType<typeof vi.fn>;
    };
    let mcidAuthService: {
        getAuthorizeUrl: ReturnType<typeof vi.fn>;
        exchangeCode: ReturnType<typeof vi.fn>;
    };
    let mcidPermissionService: {
        getMemberPermissions: ReturnType<typeof vi.fn>;
    };
    let mcidMemberService: {
        getMember: ReturnType<typeof vi.fn>;
    };

    beforeEach(() => {
        authDomain = {
            createOAuthState: vi.fn().mockReturnValue('state_123'),
            verifyOAuthState: vi.fn(),
            verifyOAuthCookieMatch: vi.fn(),
            hasDashboardAccess: vi.fn().mockReturnValue(true),
            createSessionToken: vi.fn().mockReturnValue('session_token_xyz'),
        };

        authUtil = {
            parseCookies: vi.fn().mockReturnValue({
                hr_oauth_state: 'state_123',
            }),
            getCachedPermissions: vi.fn().mockReturnValue(null),
            setCachedPermissions: vi.fn(),
        };

        mcidAuthService = {
            getAuthorizeUrl: vi
                .fn()
                .mockReturnValue(
                    'https://mcid.microclub.dz/auth?state=state_123',
                ),
            exchangeCode: vi.fn().mockResolvedValue({
                token: 'jwt_123',
                member: {
                    id: '123456789012345678',
                    username: 'sara_b',
                    displayName: 'Sara B.',
                },
            }),
        };

        mcidPermissionService = {
            getMemberPermissions: vi
                .fn()
                .mockResolvedValue(['events.create', 'events.checkin']),
        };

        mcidMemberService = {
            getMember: vi.fn().mockResolvedValue({
                discordId: '123456789012345678',
                displayName: 'Sara B.',
                username: 'sara_b',
            }),
        };

        const configService = {
            getOrThrow: vi.fn().mockReturnValue({
                sessionSecret: 'secret_12345678901234567890123456789012',
                sessionTtlSeconds: 3600,
                permissionCacheTtlSeconds: 60,
                webLoginRedirect: 'http://localhost:3000/dashboard',
            }),
            get: vi.fn().mockReturnValue('development'),
        } as unknown as ConfigService;

        service = new AuthHttpService(
            authDomain as unknown as AuthDomain,
            authUtil as unknown as any,
            mcidAuthService as unknown as McidAuthService,
            mcidPermissionService as unknown as McidPermissionService,
            mcidMemberService as unknown as McidMemberService,
            configService,
        );
    });

    it('prepares login with generated state and authorize URL', () => {
        const result = service.prepareLogin();
        expect(result.state).toBe('state_123');
        expect(result.url).toBe(
            'https://mcid.microclub.dz/auth?state=state_123',
        );
        expect(mcidAuthService.getAuthorizeUrl).toHaveBeenCalledWith(
            'state_123',
        );
    });

    it('handles callback, validates state and creates session token', async () => {
        const result = await service.handleCallback(
            {
                code: 'auth_code_abc',
                state: 'state_123',
            },
            'hr_oauth_state=state_123',
        );

        expect(authUtil.parseCookies).toHaveBeenCalledWith(
            'hr_oauth_state=state_123',
        );
        expect(authDomain.verifyOAuthCookieMatch).toHaveBeenCalledWith(
            'state_123',
            'state_123',
        );
        expect(authDomain.verifyOAuthState).toHaveBeenCalledWith('state_123');
        expect(mcidAuthService.exchangeCode).toHaveBeenCalledWith(
            'auth_code_abc',
        );
        expect(mcidPermissionService.getMemberPermissions).toHaveBeenCalledWith(
            '123456789012345678',
        );
        expect(authDomain.hasDashboardAccess).toHaveBeenCalledWith([
            'events.create',
            'events.checkin',
        ]);
        expect(authDomain.createSessionToken).toHaveBeenCalledWith({
            discordId: '123456789012345678',
            expiresAt: expect.any(Number),
            cachedCheckinGrant: true,
        });

        expect(result).toEqual({
            redirectUrl: 'http://localhost:3000/dashboard',
            sessionToken: 'session_token_xyz',
            maxAgeSeconds: 3600,
            isProduction: false,
        });
    });

    it('redirects a member with no event permission to the web no-access page, without a session', async () => {
        authDomain.hasDashboardAccess.mockReturnValue(false);

        const result = await service.handleCallback(
            { code: 'auth_code_abc', state: 'state_123' },
            'hr_oauth_state=state_123',
        );

        expect(result).toEqual({
            redirectUrl: 'http://localhost:3000/no-access',
            sessionToken: null,
            maxAgeSeconds: 0,
            isProduction: false,
        });
        expect(authDomain.createSessionToken).not.toHaveBeenCalled();
    });

    it('returns member profile and permissions for getMe (cache miss)', async () => {
        const result = await service.getMe('123456789012345678');

        expect(mcidPermissionService.getMemberPermissions).toHaveBeenCalledWith(
            '123456789012345678',
        );
        expect(authUtil.setCachedPermissions).toHaveBeenCalledWith(
            '123456789012345678',
            ['events.create', 'events.checkin'],
            60000,
        );
        expect(result).toEqual({
            data: {
                discordId: '123456789012345678',
                displayName: 'Sara B.',
                permissions: ['events.create', 'events.checkin'],
            },
        });
    });

    it('uses cached permissions for getMe when present (cache hit)', async () => {
        authUtil.getCachedPermissions.mockReturnValueOnce(['events.create']);

        const result = await service.getMe('123456789012345678');

        expect(
            mcidPermissionService.getMemberPermissions,
        ).not.toHaveBeenCalled();
        expect(result.data.permissions).toEqual(['events.create']);
    });
});
