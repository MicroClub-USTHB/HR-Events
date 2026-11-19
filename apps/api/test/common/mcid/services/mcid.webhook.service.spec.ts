import type { ConfigService } from '@nestjs/config';
import { McidCreatedWebhookSchema } from '@common/mcid/dtos/mcid.dto';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
import { McidUnauthorizedException } from '@common/mcid/exceptions/mcid.unauthorized.exception';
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

    it('lists project webhooks as paginated { items, total }', async () => {
        const result = await webhookService.listProjectWebhooks({
            limit: 10,
            offset: 0,
        });
        expect(result.items).toHaveLength(1);
        expect(result.total).toBe(1);
        expect(result.items[0]?.id).toBe('wh_fake_1');
    });

    it('lists submissions for a webhook with serverId query param', async () => {
        const result = await webhookService.listSubmissions('wh_fake_1');
        expect(result.submissions).toHaveLength(1);
        expect(result.submissions[0]?.id).toBe('sub_fake_1');
    });

    it('retrieves a single submission with serverId query param', async () => {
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
        expect(created.secret).toBe('whsec_new_secret');
    });

    it('refuses a second webhook with the same slug (409), as MCID does', async () => {
        const dto = { name: 'Form', slug: 'same-form', schema: {} };
        await webhookService.createProjectWebhook(dto);

        await expect(webhookService.createProjectWebhook(dto)).rejects.toThrow(
            McidResponseException,
        );
    });

    it('updates a project webhook it created, keeping its slug', async () => {
        const created = await webhookService.createProjectWebhook({
            name: 'Form',
            slug: 'edited-form',
            schema: {},
        });

        const updated = await webhookService.updateProjectWebhook(created.id, {
            name: 'Form v2',
            schema: { version: 1, fields: [] },
        });

        expect(updated).toMatchObject({
            id: created.id,
            name: 'Form v2',
            slug: 'edited-form',
        });
    });

    it('answers 404 when updating a webhook MCID does not have', async () => {
        await expect(
            webhookService.updateProjectWebhook('wh_unknown', { name: 'x' }),
        ).rejects.toThrow(McidResponseException);
    });

    describe('McidCreatedWebhookSchema contract tolerance', () => {
        it('parses MCID production payload with secret and without name', () => {
            const parsed = McidCreatedWebhookSchema.parse({
                id: 'wh_prod_1',
                slug: 'registration-form',
                secret: 'whsec_prod_secret_123',
            });
            expect(parsed.id).toBe('wh_prod_1');
            expect(parsed.slug).toBe('registration-form');
            expect(parsed.name).toBe('registration-form');
            expect(parsed.secret).toBe('whsec_prod_secret_123');
            expect(parsed.signingSecret).toBe('whsec_prod_secret_123');
        });

        it('parses legacy payload with name and signingSecret', () => {
            const parsed = McidCreatedWebhookSchema.parse({
                id: 'wh_legacy_1',
                name: 'Registration Form',
                slug: 'reg-form',
                signingSecret: 'whsec_legacy_secret_456',
            });
            expect(parsed.id).toBe('wh_legacy_1');
            expect(parsed.name).toBe('Registration Form');
            expect(parsed.slug).toBe('reg-form');
            expect(parsed.signingSecret).toBe('whsec_legacy_secret_456');
            expect(parsed.secret).toBe('whsec_legacy_secret_456');
        });
    });

    it('rotates a webhook secret', async () => {
        const rotated = await webhookService.rotateSecret('wh_fake_1');
        expect(rotated.signingSecret).toBe('whsec_rotated_secret');
    });

    describe('serverId validation drift guard (rejects with 400 when serverId is missing)', () => {
        let noServerService: McidWebhookService;

        beforeEach(() => {
            const noServerConfig = {
                getOrThrow: vi.fn().mockReturnValue({
                    baseUrl,
                    apiKey: 'test_api_key',
                    projectId: 'proj_123',
                    serverId: '',
                    redirectUri: 'http://localhost:3000/callback',
                    timeoutMs: 2000,
                }),
            } as unknown as ConfigService;
            const httpService = new McidHttpService(noServerConfig);
            noServerService = new McidWebhookService(httpService);
        });

        it('rejects createProjectWebhook when serverId is missing', async () => {
            await expect(
                noServerService.createProjectWebhook({
                    name: 'Form',
                    slug: 'form',
                    schema: {},
                }),
            ).rejects.toThrow(McidResponseException);
        });

        it('rejects rotateSecret when serverId is missing', async () => {
            await expect(
                noServerService.rotateSecret('wh_fake_1'),
            ).rejects.toThrow(McidResponseException);
        });

        it('rejects listSubmissions when serverId is missing', async () => {
            await expect(
                noServerService.listSubmissions('wh_fake_1'),
            ).rejects.toThrow(McidResponseException);
        });

        it('rejects getSubmission when serverId is missing', async () => {
            await expect(
                noServerService.getSubmission('wh_fake_1', 'sub_1'),
            ).rejects.toThrow(McidResponseException);
        });
    });

    describe('scope enforcement drift guard (rejects with 403 when scope is missing)', () => {
        it('rejects createProjectWebhook when lacking manage_inbound_webhooks scope', async () => {
            server.setScopes(['read_inbound_submissions']);
            await expect(
                webhookService.createProjectWebhook({
                    name: 'Form',
                    slug: 'form',
                    schema: {},
                }),
            ).rejects.toThrow(McidUnauthorizedException);
        });

        it('rejects rotateSecret when lacking manage_inbound_webhooks scope', async () => {
            server.setScopes(['read_inbound_submissions']);
            await expect(
                webhookService.rotateSecret('wh_fake_1'),
            ).rejects.toThrow(McidUnauthorizedException);
        });

        it('rejects listSubmissions when lacking read_inbound_submissions scope', async () => {
            server.setScopes(['manage_inbound_webhooks']);
            await expect(
                webhookService.listSubmissions('wh_fake_1'),
            ).rejects.toThrow(McidUnauthorizedException);
        });

        it('rejects getSubmission when lacking read_inbound_submissions scope', async () => {
            server.setScopes(['manage_inbound_webhooks']);
            await expect(
                webhookService.getSubmission('wh_fake_1', 'sub_1'),
            ).rejects.toThrow(McidUnauthorizedException);
        });
    });
});
