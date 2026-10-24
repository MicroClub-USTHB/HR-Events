import type { ConfigService } from '@nestjs/config';
import { McidAuthService } from '@common/mcid/services/mcid.auth.service';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';

describe('McidAuthService', () => {
    let server: FakeMcidServer;
    let authService: McidAuthService;
    let baseUrl: string;

    beforeAll(async () => {
        server = new FakeMcidServer();
        baseUrl = await server.start();
    });

    afterAll(async () => {
        await server.stop();
    });

    beforeEach(() => {
        server.clearOverride();
        const mockConfigService = {
            getOrThrow: vi.fn().mockReturnValue({
                baseUrl,
                apiKey: 'test_api_key',
                projectId: 'proj_123',
                serverId: 'serv_123',
                redirectUri: 'http://localhost:3000/callback',
                timeoutMs: 2000,
            }),
        } as unknown as ConfigService;

        const httpService = new McidHttpService(mockConfigService);
        authService = new McidAuthService(httpService);
    });

    it('generates a well-formed SSO authorize URL', () => {
        const url = authService.getAuthorizeUrl('sample_state_token');
        expect(url).toContain('/api/auth/sso/authorize');
        expect(url).toContain('client_id=proj_123');
        expect(url).toContain('state=sample_state_token');
        expect(url).toContain('server_id=serv_123');
    });

    it('exchanges code for session tokens and member profile', async () => {
        const result = await authService.exchangeCode('test_code_123');

        expect(result.token).toBe('fake_jwt_token');
        expect(result.refreshToken).toBe('fake_refresh_token');
        expect(result.member.id).toBe('123456789012345678');
        expect(result.roles).toHaveLength(1);
    });
});
