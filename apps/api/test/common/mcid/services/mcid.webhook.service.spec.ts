import type { ConfigService } from '@nestjs/config';
import { McidHttpService } from '@common/mcid/services/mcid.http.service';
import { McidWebhookService } from '@common/mcid/services/mcid.webhook.service';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';

describe('McidWebhookService', () => {
    let server: FakeMcidServer;
    let webhookService: McidWebhookService;
    let baseUrl: string;
    const webhookSecret =
        'whsec_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    beforeAll(async () => {
        server = new FakeMcidServer({ webhookSecret });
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
        webhookService = new McidWebhookService(httpService);
    });

    it('successfully submits payload with fresh HMAC signature', async () => {
        await expect(
            webhookService.submitInboundWebhook('wh_test_123', webhookSecret, {
                name: 'John Doe',
                email: 'john@example.com',
            }),
        ).resolves.not.toThrow();
    });

    it('fails if webhook signature is rejected by server', async () => {
        const wrongSecret =
            'whsec_ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';

        await expect(
            webhookService.submitInboundWebhook('wh_test_123', wrongSecret, {
                name: 'John Doe',
            }),
        ).rejects.toThrow();
    });

    it('lists project webhooks', async () => {
        const webhooks = await webhookService.listProjectWebhooks();
        expect(webhooks).toHaveLength(1);
        expect(webhooks[0]?.id).toBe('wh_fake_1');
    });

    it('lists submissions for a webhook', async () => {
        const result = await webhookService.listSubmissions('wh_fake_1');
        expect(result.submissions).toHaveLength(1);
        expect(result.submissions[0]?.id).toBe('sub_fake_1');
    });

    it('retrieves a single submission', async () => {
        const sub = await webhookService.getSubmission(
            'wh_fake_1',
            'sub_exact_9',
        );
        expect(sub.id).toBe('sub_exact_9');
        expect(sub.payload).toEqual({ email: 'staff@microclub.dz' });
    });

    it('creates a project webhook and receives signing secret', async () => {
        const created = await webhookService.createProjectWebhook({
            name: 'New Form',
            slug: 'new-form',
            schema: { type: 'object' },
        });
        expect(created.id).toBe('wh_new_1');
        expect(created.signingSecret).toBe('whsec_new_secret');
    });

    it('rotates a webhook secret', async () => {
        const rotated = await webhookService.rotateSecret('wh_fake_1');
        expect(rotated.signingSecret).toBe('whsec_rotated_secret');
    });
});
