import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';

/**
 * Default-deny guard: every route is refused unless it carries `@AppPublic()`.
 * The MCID session check (spec F11) replaces the refusal for non-public routes.
 */
@Injectable()
export class AppAuthGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
            AppPublicMetaKey,
            [context.getHandler(), context.getClass()],
        );
        if (isPublic) {
            return true;
        }

        throw new AppUnauthorizedException();
    }
}
