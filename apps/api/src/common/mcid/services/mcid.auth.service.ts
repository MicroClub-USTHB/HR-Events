import { Injectable } from '@nestjs/common';
import type { McidTokenResponseDto } from '@common/mcid/dtos/mcid.dto';
import { McidTokenResponseSchema } from '@common/mcid/dtos/mcid.dto';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';

@Injectable()
export class McidAuthService {
    constructor(private readonly mcidHttpService: McidHttpService) {}

    /**
     * Builds the MCID SSO Authorize URL for user sign-in.
     */
    getAuthorizeUrl(state: string): string {
        const config = this.mcidHttpService.getConfig();
        const params = new URLSearchParams({
            client_id: config.projectId,
            redirect_uri: config.redirectUri,
            server_id: config.serverId,
            state,
        });

        return `${config.baseUrl}/api/auth/sso/authorize?${params.toString()}`;
    }

    /**
     * Exchanges the one-time code for session tokens and member info.
     */
    async exchangeCode(code: string): Promise<McidTokenResponseDto> {
        const config = this.mcidHttpService.getConfig();
        return this.mcidHttpService.post<McidTokenResponseDto>(
            '/api/auth/token',
            {
                clientId: config.projectId,
                code,
                redirectUri: config.redirectUri,
            },
            McidTokenResponseSchema,
        );
    }
}
