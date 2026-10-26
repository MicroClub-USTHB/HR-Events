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
