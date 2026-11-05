import {
    applyDecorators,
    SetMetadata,
    createParamDecorator,
} from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation } from '@nestjs/swagger';
import { ApiErrorResponse } from '@common/response/utils/response.openapi.util';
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
    applyDecorators(
        SetMetadata(AuthRequirePermissionMetaKey, permission),
        ApiCookieAuth('hr_session'),
        ApiOperation({
            description: `Requires the hr_session cookie and the ${permission} permission.`,
        }),
        ApiErrorResponse(401, 'Missing or invalid session error envelope.'),
        ApiErrorResponse(403, 'Missing required permission error envelope.'),
        ApiErrorResponse(503, 'MCID unavailable error envelope.'),
    );

/**
 * Requires at least one of the declared permissions to access the route.
 * @public
 */
export const RequireAnyPermission = (permissions: string[]) =>
    applyDecorators(
        SetMetadata(AuthRequireAnyPermissionMetaKey, permissions),
        ApiCookieAuth('hr_session'),
        ApiOperation({
            description: `Requires the hr_session cookie and any one of these permissions: ${permissions.join(', ')}.`,
        }),
        ApiErrorResponse(401, 'Missing or invalid session error envelope.'),
        ApiErrorResponse(403, 'Missing required permission error envelope.'),
        ApiErrorResponse(503, 'MCID unavailable error envelope.'),
    );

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
