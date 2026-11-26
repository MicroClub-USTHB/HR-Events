import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { FakeMcidServer } from '@common/mcid/utils/mcid.fake-server.util';

describe('FakeMcidServer', () => {
    let server: FakeMcidServer;
    let baseUrl: string;

    beforeAll(async () => {
        server = new FakeMcidServer();
        baseUrl = await server.start();
    });

    afterAll(async () => {
        await server.stop();
    });

    afterEach(() => {
        server.clearOverride();
    });

    it('returns 401 when API key is missing', async () => {
        const res = await fetch(`${baseUrl}/api/permissions/check`, {
            method: 'POST',
            body: JSON.stringify({}),
        });

        expect(res.status).toBe(401);
    });

    it('supports custom override status and body', async () => {
        server.setOverride(503, { error: 'Temporarily down' });

        const res = await fetch(`${baseUrl}/api/permissions/check`, {
            method: 'POST',
            headers: { 'X-API-Key': 'key' },
        });

        expect(res.status).toBe(503);
        const data = await res.json();
        expect(data).toEqual({ error: 'Temporarily down' });
    });

    it('creates a distinct Discord entity per call', async () => {
        const create = async (name: string) => {
            const res = await fetch(`${baseUrl}/api/servers/s1/channels`, {
                method: 'POST',
                headers: { 'X-API-Key': 'key', 'Idempotency-Key': name },
                body: JSON.stringify({ name }),
            });

            return (await res.json()) as { id: string; name: string };
        };

        const first = await create('general');
        const second = await create('help');

        expect(first.id).not.toBe(second.id);
        expect(second.name).toBe('help');
    });

    it('refuses a channel create without an idempotency key, as MCID does', async () => {
        const res = await fetch(`${baseUrl}/api/servers/s1/channels`, {
            method: 'POST',
            headers: { 'X-API-Key': 'key' },
            body: JSON.stringify({ name: 'general' }),
        });

        expect(res.status).toBe(400);
    });

    it('replays the stored answer for a repeated idempotency key', async () => {
        const create = async () =>
            fetch(`${baseUrl}/api/servers/s1/roles`, {
                method: 'POST',
                headers: { 'X-API-Key': 'key', 'Idempotency-Key': 'role-1' },
                body: JSON.stringify({ name: 'Staff' }),
            });

        const first = await create();
        const second = await create();

        expect(await second.json()).toEqual(await first.json());
        expect(first.headers.get('Idempotent-Replayed')).toBeNull();
        expect(second.headers.get('Idempotent-Replayed')).toBe('true');
    });

    it('creates an invite for a channel', async () => {
        const res = await fetch(
            `${baseUrl}/api/servers/s1/channels/c1/invites`,
            { method: 'POST', headers: { 'X-API-Key': 'key' }, body: '{}' },
        );
        const invite = (await res.json()) as { code: string; url: string };

        expect(res.status).toBe(201);
        expect(invite.url).toBe(`https://discord.gg/${invite.code}`);
    });

    it('listens on a fixed port when one is given', async () => {
        const probe = createServer();
        const port = await new Promise<number>(resolve => {
            probe.listen(0, '127.0.0.1', () => {
                resolve((probe.address() as AddressInfo).port);
            });
        });
        await new Promise(resolve => probe.close(resolve));

        const fixed = new FakeMcidServer({ port });
        const url = await fixed.start();
        try {
            expect(url).toBe(`http://127.0.0.1:${port}`);
        } finally {
            await fixed.stop();
        }
    });
});
