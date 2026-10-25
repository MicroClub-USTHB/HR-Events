import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import type { IAuthConfig } from '@configs/auth.config';
import {
    AuthRequireAnyPermissionMetaKey,
    AuthRequirePermissionMetaKey,
} from '@modules/auth/constants/auth.constant';
import type { IAuthSessionPayload } from '@modules/auth/interfaces/auth.interface';
import { AuthUtil } from '@modules/auth/utils/auth.util';

/**
 * Validates that an authenticated member holds the permission declared on the route.
 * Fails closed if MCID is down, unless it is checkin with a cached grant.
 */
@Injectable()
export class AppPermissionGuard implements CanActivate {
    private readonly cacheTtlMs: number;

    constructor(
        private readonly reflector: Reflector,
        private readonly mcidPermissionService: McidPermissionService,
        private readonly authUtil: AuthUtil,
        private readonly configService: ConfigService,
    ) {
        const authConfig = this.configService.getOrThrow<IAuthConfig>('auth');
        this.cacheTtlMs = authConfig.permissionCacheTtlSeconds * 1000;
    }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
            AppPublicMetaKey,
            [context.getHandler(), context.getClass()],
        );
        if (isPublic) {
            return true;
        }

        const requiredPermission = this.reflector.getAllAndOverride<
            string | undefined
        >(AuthRequirePermissionMetaKey, [
            context.getHandler(),
            context.getClass(),
        ]);

        const requiredAnyPermissions = this.reflector.getAllAndOverride<
            string[] | undefined
        >(AuthRequireAnyPermissionMetaKey, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (
            !requiredPermission &&
            (!requiredAnyPermissions || requiredAnyPermissions.length === 0)
        ) {
            throw new AppForbiddenException('No permission declared for route');
        }

        const request = context.switchToHttp().getRequest<{
            discordId?: string;
            session?: IAuthSessionPayload;
        }>();

        const discordId = request.discordId;
        if (!discordId) {
            throw new AppForbiddenException('No authenticated Discord ID');
        }

        let permissions = this.authUtil.getCachedPermissions(discordId);

        if (!permissions) {
            try {
                permissions =
                    await this.mcidPermissionService.getMemberPermissions(
                        discordId,
                    );
                this.authUtil.setCachedPermissions(
                    discordId,
                    permissions,
                    this.cacheTtlMs,
                );
            } catch (error) {
                if (error instanceof McidUnavailableException) {
                    const isCheckin =
                        requiredPermission === 'events.checkin' ||
                        requiredAnyPermissions?.includes('events.checkin');
                    if (
                        isCheckin &&
                        request.session?.cachedCheckinGrant === true
                    ) {
                        return true;
                    }
                    throw error;
                }
                if (
                    error instanceof McidResponseException &&
                    error.responseStatus === 404
                ) {
                    throw new AppForbiddenException('Member not found in MCID');
                }
                if (error instanceof McidUnauthorizedException) {
                    throw new AppUnknownException(error);
                }
                throw error;
            }
        }

        if (requiredPermission && permissions.includes(requiredPermission)) {
            return true;
        }

        if (
            requiredAnyPermissions &&
            requiredAnyPermissions.some(p => permissions?.includes(p))
        ) {
            return true;
        }

        throw new AppForbiddenException();
    }
}
