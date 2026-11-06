import type { Response } from 'express';
import { Controller, Get, Headers, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AppPublic } from '@app/decorators/app.decorator';
import { ApiRedirectResponse } from '@app/decorators/app.swagger.decorator';
import { Query } from '@common/request/decorators/request.decorator';
import {
    AuthOauthStateCookieName,
    AuthSessionCookieName,
} from '@modules/auth/constants/auth.constant';
import { AuthCallbackRequestSchema } from '@modules/auth/dtos/request/auth.callback.request.dto';
import type { AuthCallbackRequestDto } from '@modules/auth/dtos/request/auth.callback.request.dto';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

@Controller({ version: '1', path: '/auth' })
@ApiTags('Authentication')
@Throttle({ default: { limit: 30, ttl: 60000 } })
export class AuthPublicController {
    constructor(private readonly authHttpService: AuthHttpService) {}

    @Get('/login')
    @ApiRedirectResponse('Start Micro Club sign-in')
    @AppPublic({ reason: 'OAuth SSO entry point to redirect to MCID' })
    login(@Res({ passthrough: true }) res: Response): void {
        const { url, state } = this.authHttpService.prepareLogin();
        res.cookie(AuthOauthStateCookieName, state, {
            httpOnly: true,
            secure: this.authHttpService.isProduction,
            sameSite: 'lax',
            maxAge: 10 * 60 * 1000,
            path: '/',
        });
        res.redirect(302, url);
    }

    @Get('/callback')
    @ApiRedirectResponse('Complete Micro Club sign-in')
    @AppPublic({ reason: 'OAuth callback entry point from MCID' })
    async callback(
        @Query({ schema: AuthCallbackRequestSchema })
        query: AuthCallbackRequestDto,
        @Headers('cookie') cookieHeader: string | undefined,
        @Res({ passthrough: true }) res: Response,
    ): Promise<void> {
        const result = await this.authHttpService.handleCallback(
            query,
            cookieHeader,
        );

        res.clearCookie(AuthOauthStateCookieName, { path: '/' });

        if (result.sessionToken) {
            res.cookie(AuthSessionCookieName, result.sessionToken, {
                httpOnly: true,
                secure: result.isProduction,
                sameSite: 'lax',
                maxAge: result.maxAgeSeconds * 1000,
                path: '/',
            });
        }

        res.redirect(302, result.redirectUrl);
    }
}
