import type { Response } from 'express';
import {
    Controller,
    Get,
    Headers,
    HttpCode,
    HttpStatus,
    Post,
    Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AppPublic } from '@app/decorators/app.decorator';
import { Query } from '@common/request/decorators/request.decorator';
import {
    AuthOauthStateCookieName,
    AuthSessionCookieName,
} from '@modules/auth/constants/auth.constant';
import { AuthCallbackRequestSchema } from '@modules/auth/dtos/request/auth.callback.request.dto';
import type { AuthCallbackRequestDto } from '@modules/auth/dtos/request/auth.callback.request.dto';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

@Controller({ version: '1', path: '/auth' })
@Throttle({ default: { limit: 30, ttl: 60000 } })
export class AuthPublicController {
    constructor(private readonly authHttpService: AuthHttpService) {}

    @Get('/login')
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

        res.cookie(AuthSessionCookieName, result.sessionToken, {
            httpOnly: true,
            secure: result.isProduction,
            sameSite: 'lax',
            maxAge: result.maxAgeSeconds * 1000,
            path: '/',
        });

        res.redirect(302, result.redirectUrl);
    }

    @Post('/logout')
    @AppPublic({ reason: 'Unconditional session cookie clearance' })
    @HttpCode(HttpStatus.NO_CONTENT)
    logout(@Res({ passthrough: true }) res: Response): void {
        res.clearCookie(AuthSessionCookieName, { path: '/' });
    }
}
