import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import { AuthSessionCookieName } from '@modules/auth/constants/auth.constant';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import type { IAuthSessionPayload } from '@modules/auth/interfaces/auth.interface';
import { AuthUtil } from '@modules/auth/utils/auth.util';

/**
 * Default-deny guard: every route is refused unless it carries `@AppPublic()`.
 * Protected routes require a valid signed session cookie.
 */
@Injectable()
export class AppAuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly authDomain: AuthDomain,
        private readonly authUtil: AuthUtil,
    ) {}

    canActivate(context: ExecutionContext): boolean {
        const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
            AppPublicMetaKey,
            [context.getHandler(), context.getClass()],
        );
        if (isPublic) {
            return true;
        }

        const request = context.switchToHttp().getRequest<{
            headers: { cookie?: string };
            discordId?: string;
            session?: IAuthSessionPayload;
        }>();

        const cookies = this.authUtil.parseCookies(request.headers.cookie);
        const sessionToken = cookies[AuthSessionCookieName];
        if (!sessionToken) {
            throw new AppUnauthorizedException();
        }

        try {
            const payload = this.authDomain.verifySessionToken(sessionToken);
            request.discordId = payload.discordId;
            request.session = payload;
            return true;
        } catch {
            throw new AppUnauthorizedException();
        }
    }
}
