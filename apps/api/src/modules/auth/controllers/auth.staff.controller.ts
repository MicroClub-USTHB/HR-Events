import type { Response } from 'express';
import {
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Post,
    Res,
} from '@nestjs/common';
import { AppPublic } from '@app/decorators/app.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import {
    AuthSessionCookieName,
    DashboardEventPermissions,
} from '@modules/auth/constants/auth.constant';
import {
    CurrentDiscordId,
    RequireAnyPermission,
} from '@modules/auth/decorators/auth.permission.decorator';
import type { AuthMeDto } from '@modules/auth/dtos/auth.dto';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

@Controller({ version: '1', path: '/auth' })
export class AuthStaffController {
    constructor(private readonly authHttpService: AuthHttpService) {}

    @Get('/me')
    @RequireAnyPermission([...DashboardEventPermissions])
    async me(
        @CurrentDiscordId() discordId: string,
    ): Promise<IResponseReturn<AuthMeDto>> {
        return this.authHttpService.getMe(discordId);
    }

    @Post('/logout')
    @AppPublic({ reason: 'Unconditional session cookie clearance' })
    @HttpCode(HttpStatus.NO_CONTENT)
    logout(@Res({ passthrough: true }) res: Response): void {
        res.clearCookie(AuthSessionCookieName, { path: '/' });
    }
}
