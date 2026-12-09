import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { McidBadResponseException } from '@common/mcid/exceptions/mcid.bad-response.exception';
import { McidResponseException } from '@common/mcid/exceptions/mcid.response.exception';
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

    it('answers 502, never 401, when MCID refuses the project (the staff session is fine)', async () => {
        server.setOverride(403, { error: 'Forbidden' });

        const schema = z.object({ ok: z.boolean() });
        await expect(service.get('/api/test', schema)).rejects.toMatchObject({
            httpStatus: 502,
        });
    });

    it('throws McidUnauthorizedException when server answers 403', async () => {
        server.setOverride(403, { error: 'Forbidden' });

        const schema = z.object({ ok: z.boolean() });
        await expect(service.get('/api/test', schema)).rejects.toThrow(
            McidUnauthorizedException,
        );
    });

    it('throws McidResponseException with status and message when server answers 404', async () => {
        server.setOverride(404, { error: 'Resource not found' });

        const schema = z.object({ ok: z.boolean() });
        await expect(
            service.get('/api/servers/serv_123/members/unknown', schema),
        ).rejects.toThrow(McidResponseException);

        try {
            await service.get('/api/servers/serv_123/members/unknown', schema);
        } catch (err) {
            expect(err).toBeInstanceOf(McidResponseException);
            const responseErr = err as McidResponseException;
            expect(responseErr.responseStatus).toBe(404);
            expect(responseErr.message).toBe('Resource not found');
        }
    });

    it('retries idempotent GET requests on 500 error and succeeds on retry', async () => {
        server.setOverrideQueue([
            { status: 500, body: { error: 'transient failure' } },
            {
                status: 200,
                body: {
                    discordId: '123456789012345678',
                    username: 'club_member_jane',
                },
            },
        ]);

        const schema = z.object({
            discordId: z.string(),
            username: z.string(),
        });

        const result = await service.get(
            '/api/servers/serv_123/members/123456789012345678',
            schema,
        );

        expect(result.username).toBe('club_member_jane');
        expect(server.getRequestCount()).toBe(2);
    });

    it('does not retry non-idempotent POST requests on 500 error', async () => {
        server.setOverride(500, { error: 'Internal server error' });

        const schema = z.object({ id: z.string() });
        await expect(
            service.post(
                '/api/servers/serv_123/channels',
                { name: 'dev' },
                schema,
            ),
        ).rejects.toThrow(McidUnavailableException);

        expect(server.getRequestCount()).toBe(1);
    });

    it('retries POST requests if Idempotency-Key header is provided', async () => {
        server.setOverrideQueue([
            { status: 500, body: { error: 'temporary flake' } },
            {
                status: 201,
                body: { id: 'chan_new_1', name: 'dev' },
            },
        ]);

        const schema = z.object({ id: z.string(), name: z.string() });
        const result = await service.post(
            '/api/servers/serv_123/channels',
            { name: 'dev' },
            schema,
            { 'Idempotency-Key': 'unique-token-xyz' },
        );

        expect(result.id).toBe('chan_new_1');
        expect(server.getRequestCount()).toBe(2);
    });

    it('throws McidUnavailableException on 500 error after all retries are exhausted', async () => {
        server.setOverride(500, { error: 'Internal server error' });

        const schema = z.object({ ok: z.boolean() });
        await expect(service.get('/api/test', schema)).rejects.toThrow(
            McidUnavailableException,
        );
        expect(server.getRequestCount()).toBe(3);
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

    describe('logs', () => {
        const memberPath = '/api/servers/serv_123/members/123456789012345678';
        const schema = z.object({ discordId: z.string() });

        const warnings = (spy: { mock: { calls: unknown[][] } }): string =>
            spy.mock.calls.flat().map(String).join('\n');

        it('a retried server error with the path, never the Discord ID', async () => {
            const warn = vi
                .spyOn(Logger.prototype, 'warn')
                .mockImplementation(() => undefined);
            server.setOverride(500, { error: 'Internal server error' });

            await expect(service.get(memberPath, schema)).rejects.toThrow(
                McidUnavailableException,
            );

            const output = warnings(warn);
            expect(output).toContain('GET /api/servers/serv_123/members/:id');
            expect(output).not.toContain('123456789012345678');
            warn.mockRestore();
        });

        it('an unreachable MCID with the path, never the Discord ID', async () => {
            const warn = vi
                .spyOn(Logger.prototype, 'warn')
                .mockImplementation(() => undefined);
            const unreachable = new McidHttpService({
                getOrThrow: vi.fn().mockReturnValue({
                    baseUrl: 'http://127.0.0.1:1',
                    apiKey: 'test_api_key',
                    timeoutMs: 2000,
                }),
            } as unknown as ConfigService);

            await expect(unreachable.get(memberPath, schema)).rejects.toThrow(
                McidUnavailableException,
            );

            const output = warnings(warn);
            expect(output).toContain('GET /api/servers/serv_123/members/:id');
            expect(output).not.toContain('123456789012345678');
            warn.mockRestore();
        });
    });
});
