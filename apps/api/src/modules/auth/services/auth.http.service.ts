import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { McidAuthService } from '@common/mcid/services/mcid.auth.service';
import { McidMemberService } from '@common/mcid/services/mcid.member.service';
import { McidPermissionService } from '@common/mcid/services/mcid.permission.service';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import type { IAuthConfig } from '@configs/auth.config';
import { AuthOauthStateCookieName } from '@modules/auth/constants/auth.constant';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import type { AuthMeDto } from '@modules/auth/dtos/auth.dto';
import type { AuthCallbackRequestDto } from '@modules/auth/dtos/request/auth.callback.request.dto';
import { AuthUtil } from '@modules/auth/utils/auth.util';

@Injectable()
export class AuthHttpService {
    private readonly config: IAuthConfig;

    constructor(
        private readonly authDomain: AuthDomain,
        private readonly authUtil: AuthUtil,
        private readonly mcidAuthService: McidAuthService,
        private readonly mcidPermissionService: McidPermissionService,
        private readonly mcidMemberService: McidMemberService,
        private readonly configService: ConfigService,
    ) {
        this.config = this.configService.getOrThrow<IAuthConfig>('auth');
    }

    get isProduction(): boolean {
        return this.configService.get<string>('app.env') === 'production';
    }

    prepareLogin(): { url: string; state: string } {
        const state = this.authDomain.createOAuthState();
        const url = this.mcidAuthService.getAuthorizeUrl(state);
        return { url, state };
    }

    async handleCallback(
        dto: AuthCallbackRequestDto,
        cookieHeader?: string,
    ): Promise<{
        redirectUrl: string;
        /** `null` when the member holds no event permission: no session is issued. */
        sessionToken: string | null;
        maxAgeSeconds: number;
        isProduction: boolean;
    }> {
        const cookies = this.authUtil.parseCookies(cookieHeader);
        const cookieState = cookies[AuthOauthStateCookieName];
        this.authDomain.verifyOAuthCookieMatch(cookieState, dto.state);

        this.authDomain.verifyOAuthState(dto.state);

        const tokenResponse = await this.mcidAuthService.exchangeCode(dto.code);
        const discordId = tokenResponse.member.id;

        const permissions =
            await this.mcidPermissionService.getMemberPermissions(discordId);

        this.authUtil.setCachedPermissions(
            discordId,
            permissions,
            this.config.permissionCacheTtlSeconds * 1000,
        );

        const isProduction =
            this.configService.get<string>('app.env') === 'production';

        // The browser is waiting on this redirect, so a member without access goes to the web app's page for it.
        if (!this.authDomain.hasDashboardAccess(permissions)) {
            return {
                redirectUrl: new URL(
                    '/no-access',
                    this.config.webLoginRedirect,
                ).toString(),
                sessionToken: null,
                maxAgeSeconds: 0,
                isProduction,
            };
        }

        const cachedCheckinGrant = permissions.includes('events.checkin');
        const now = Math.floor(Date.now() / 1000);
        const sessionToken = this.authDomain.createSessionToken({
            discordId,
            expiresAt: now + this.config.sessionTtlSeconds,
            cachedCheckinGrant,
        });

        return {
            redirectUrl: this.config.webLoginRedirect,
            sessionToken,
            maxAgeSeconds: this.config.sessionTtlSeconds,
            isProduction,
        };
    }

    async getMe(discordId: string): Promise<IResponseReturn<AuthMeDto>> {
        const cachedPermissions = this.authUtil.getCachedPermissions(discordId);
        const [member, permissions] = await Promise.all([
            this.mcidMemberService.getMember(discordId),
            cachedPermissions !== null
                ? Promise.resolve(cachedPermissions)
                : this.mcidPermissionService
                      .getMemberPermissions(discordId)
                      .then(perms => {
                          this.authUtil.setCachedPermissions(
                              discordId,
                              perms,
                              this.config.permissionCacheTtlSeconds * 1000,
                          );
                          return perms;
                      }),
        ]);

        const displayName =
            member.displayName ?? member.globalName ?? member.username;

        return {
            data: {
                discordId,
                displayName,
                permissions,
            },
        };
    }
}
