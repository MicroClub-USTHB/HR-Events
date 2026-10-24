import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import { AppAuthGuard } from '@app/guards/app.auth.guard';
import type { AuthDomain } from '@modules/auth/domains/auth.domain';
import { AuthUtil } from '@modules/auth/utils/auth.util';

describe('AppAuthGuard', () => {
    let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };
    let authDomain: { verifySessionToken: ReturnType<typeof vi.fn> };
    let authUtil: AuthUtil;
    let guard: AppAuthGuard;

    const createContext = (cookieHeader?: string) => {
        const req: {
            headers: { cookie?: string };
            discordId?: string;
            session?: unknown;
        } = {
            headers: { cookie: cookieHeader },
        };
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
        authDomain = { verifySessionToken: vi.fn() };
        authUtil = new AuthUtil();
        guard = new AppAuthGuard(
            reflector as unknown as Reflector,
            authDomain as unknown as AuthDomain,
            authUtil,
        );
    });

    it('lets a public route through without checking session', () => {
        reflector.getAllAndOverride.mockReturnValue(true);
        const ctx = createContext();

        expect(guard.canActivate(ctx)).toBe(true);
        expect(authDomain.verifySessionToken).not.toHaveBeenCalled();
    });

    it('refuses non-public route when session cookie is missing', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);
        const ctx = createContext();

        expect(() => guard.canActivate(ctx)).toThrow(AppUnauthorizedException);
    });

    it('refuses non-public route when session token fails verification', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);
        authDomain.verifySessionToken.mockImplementation(() => {
            throw new Error('tampered');
        });
        const ctx = createContext('hr_session=tampered.token');

        expect(() => guard.canActivate(ctx)).toThrow(AppUnauthorizedException);
    });

    it('authenticates valid session, attaches discordId and session to request', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);
        authDomain.verifySessionToken.mockReturnValue({
            discordId: '123456789012345678',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });

        const ctx = createContext('hr_session=valid.token');
        const allowed = guard.canActivate(ctx);

        expect(allowed).toBe(true);
        expect(ctx.req.discordId).toBe('123456789012345678');
        expect(ctx.req.session).toEqual({
            discordId: '123456789012345678',
            expiresAt: 2000000000,
            cachedCheckinGrant: true,
        });
    });
});
