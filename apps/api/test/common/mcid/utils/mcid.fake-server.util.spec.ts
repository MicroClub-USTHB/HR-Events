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
});
