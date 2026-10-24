import type { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { McidBadResponseException } from '@common/mcid/exceptions/mcid.bad-response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
import { McidUnavailableException } from '@common/mcid/exceptions/mcid.unavailable.exception';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';

describe('McidHttpService', () => {
    let server: FakeMcidServer;
    let service: McidHttpService;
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

        service = new McidHttpService(mockConfigService);
    });

    it('successfully gets and validates data against schema', async () => {
        const schema = z.object({
            discordId: z.string(),
            username: z.string(),
        });

        const result = await service.get(
            '/api/servers/serv_123/members/123456789012345678',
            schema,
        );

        expect(result.discordId).toBe('123456789012345678');
        expect(result.username).toBe('club_member_jane');
    });

    it('throws McidUnauthorizedException when server answers 401', async () => {
        server.setOverride(401, { error: 'Invalid key' });

        const schema = z.object({ ok: z.boolean() });
        await expect(service.get('/api/test', schema)).rejects.toThrow(
            McidUnauthorizedException,
        );
    });

    it('throws McidUnavailableException on 500 error', async () => {
        server.setOverride(500, { error: 'Internal server error' });

        const schema = z.object({ ok: z.boolean() });
        await expect(service.get('/api/test', schema)).rejects.toThrow(
            McidUnavailableException,
        );
    });

    it('throws McidBadResponseException when payload violates zod schema', async () => {
        // Returns members payload, but we require a non-existent field
        const strictSchema = z.object({
            nonExistentRequiredField: z.string(),
        });

        await expect(
            service.get(
                '/api/servers/serv_123/members/123456789012345678',
                strictSchema,
            ),
        ).rejects.toThrow(McidBadResponseException);
    });
});
