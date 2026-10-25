import type { ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Reflector } from '@nestjs/core';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { AppPermissionGuard } from '@app/guards/app.permission.guard';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import type { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
} from '@modules/auth/constants/auth.constant';
import type { IAuthSessionPayload } from '@modules/auth/interfaces/auth.interface';
import { AuthUtil } from '@modules/auth/utils/auth.util';

describe('AppPermissionGuard', () => {
    let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };
    let mcidPermissionService: {
        getMemberPermissions: ReturnType<typeof vi.fn>;
    };
    let authUtil: AuthUtil;
    let guard: AppPermissionGuard;

    const createContext = (
        discordId?: string,
        session?: IAuthSessionPayload,
    ) => {
        const req = { discordId, session };
        return {
            getHandler: () => undefined,
            getClass: () => undefined,
            switchToHttp: () => ({
                getRequest: () => req,
            }),
            req,
        } as unknown as ExecutionContext & { req: typeof req };
    };

    beforeEach(() => {
        reflector = { getAllAndOverride: vi.fn() };
        mcidPermissionService = {
            getMemberPermissions: vi.fn(),
        };
        authUtil = new AuthUtil();

        const configService = {
            getOrThrow: vi.fn().mockReturnValue({
                permissionCacheTtlSeconds: 60,
            }),
        } as unknown as ConfigService;

        guard = new AppPermissionGuard(
            reflector as unknown as Reflector,
            mcidPermissionService as unknown as McidPermissionService,
            authUtil,
            configService,
        );
    });

    it('lets public routes through without checking permissions', async () => {
        reflector.getAllAndOverride.mockReturnValueOnce(true);
        const ctx = createContext('123');

        await expect(guard.canActivate(ctx)).resolves.toBe(true);
        expect(
            mcidPermissionService.getMemberPermissions,
        ).not.toHaveBeenCalled();
    });

    it('throws AppForbiddenException if route has no permission decorator', async () => {
        // isPublic = false, requiredPermission = undefined, requiredAny = undefined
        reflector.getAllAndOverride.mockReturnValue(undefined);
        const ctx = createContext('123');

        await expect(guard.canActivate(ctx)).rejects.toThrow(
            AppForbiddenException,
        );
    });

    it('allows member who holds the single required permission', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.create';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockResolvedValue([
            'events.create',
            'events.review',
        ]);

        const ctx = createContext('123456789012345678');
        await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('denies member who lacks the single required permission', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.create';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockResolvedValue([
            'events.review',
        ]);

        const ctx = createContext('123456789012345678');
        await expect(guard.canActivate(ctx)).rejects.toThrow(
            AppForbiddenException,
        );
    });

    it('allows member holding at least one of any-of permissions', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequireAnyPermissionMetaKey) {
                return ['events.create', 'events.review'];
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockResolvedValue([
            'events.review',
        ]);

        const ctx = createContext('123456789012345678');
        await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('allows check-in with cached grant when MCID is down', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.checkin';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockRejectedValue(
            new McidUnavailableException('MCID outage'),
        );

        const ctx = createContext('123', {
            discordId: '123',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });

        await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('fails closed (throws McidUnavailableException) when MCID is down for non-checkin route', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.review';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockRejectedValue(
            new McidUnavailableException('MCID outage'),
        );

        const ctx = createContext('123', {
            discordId: '123',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });

        await expect(guard.canActivate(ctx)).rejects.toThrow(
            McidUnavailableException,
        );
    });

    it('does NOT fall back to checkin grant on 403/404 McidResponseException (revoked member)', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.checkin';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockRejectedValue(
            new McidResponseException(403, 'Forbidden'),
        );

        const ctx = createContext('revoked_user', {
            discordId: 'revoked_user',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });

        await expect(guard.canActivate(ctx)).rejects.toThrow(
            McidResponseException,
        );
    });

    it('maps MCID 404 response to AppForbiddenException for non-member', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.create';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockRejectedValue(
            new McidResponseException(404, 'Member not found'),
        );

        const ctx = createContext('unknown_user');

        await expect(guard.canActivate(ctx)).rejects.toThrow(
            AppForbiddenException,
        );
    });

    it('maps McidUnauthorizedException to AppUnknownException so 401 does not reach client', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.create';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockRejectedValue(
            new McidUnauthorizedException('MCID rejected API credentials'),
        );

        const ctx = createContext('user_123');

        await expect(guard.canActivate(ctx)).rejects.toThrow(
            AppUnknownException,
        );
    });

    it('uses in-memory cached permissions within TTL', async () => {
        reflector.getAllAndOverride.mockImplementation((key: string) => {
            if (key === AuthRequirePermissionMetaKey) {
                return 'events.create';
            }
            return undefined;
        });

        mcidPermissionService.getMemberPermissions.mockResolvedValue([
            'events.create',
        ]);

        const ctx = createContext('user_abc');
        await guard.canActivate(ctx);
        await guard.canActivate(ctx);

        expect(
            mcidPermissionService.getMemberPermissions,
        ).toHaveBeenCalledTimes(1);
    });
});
