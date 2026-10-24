import { SetMetadata, createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
} from '@modules/auth/constants/auth.constant';
import type { IAuthSessionPayload } from '@modules/auth/interfaces/auth.interface';

/**
 * Requires a single permission to access the decorated route.
 * @public
 */
export const RequirePermission = (permission: string) =>
    SetMetadata(AuthRequirePermissionMetaKey, permission);

/**
 * Requires at least one of the declared permissions to access the route.
 * @public
 */
export const RequireAnyPermission = (permissions: string[]) =>
    SetMetadata(AuthRequireAnyPermissionMetaKey, permissions);

/**
 * Injects the authenticated member's Discord ID from the request context.
 * @public
 */
export const CurrentDiscordId = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext): string => {
        const req = ctx.switchToHttp().getRequest<{ discordId?: string }>();
        return req.discordId ?? '';
    },
);

/**
 * Injects the decoded session payload from the request context.
 * @public
 */
export const CurrentSession = createParamDecorator(
    (
        _data: unknown,
        ctx: ExecutionContext,
    ): IAuthSessionPayload | undefined => {
        const req = ctx
            .switchToHttp()
            .getRequest<{ session?: IAuthSessionPayload }>();
        return req.session;
    },
);
