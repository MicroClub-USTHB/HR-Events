import type { ConfigService } from '@nestjs/config';
import { MultiaiHttpService } from '@common/multiai/services/multiai.http.service';
import type { IMultiaiConfig } from '@configs/multiai.config';

const config: IMultiaiConfig = {
    enabled: true,
    baseUrl: 'http://multiai.test',
    serviceKey: 'k3y',
    timeoutMs: 5000,
};

const payload = {
    external_id: 'e1',
    name: 'Hackathon',
    starts_at: '2026-12-01T18:00:00.000Z',
    ends_at: '2026-12-01T22:00:00.000Z',
};

function build(overrides: Partial<IMultiaiConfig> = {}): MultiaiHttpService {
    return new MultiaiHttpService({
        getOrThrow: () => ({ ...config, ...overrides }),
    } as unknown as ConfigService);
}

describe('MultiaiHttpService', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('POSTs the exact url, service key header and JSON body', async () => {
        fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));

        const result = await build().pushEvent(payload);

        expect(result).toEqual({ ok: true });
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('http://multiai.test/internal/events');
        expect(init.method).toBe('POST');
        expect(init.headers).toMatchObject({
            'Content-Type': 'application/json',
            'X-Service-Key': 'k3y',
        });
        expect(JSON.parse(init.body as string)).toEqual(payload);
    });

    it.each([401, 422, 500])(
        'reports a %i response as not ok',
        async status => {
            fetchMock.mockResolvedValue(new Response('nope', { status }));

            const result = await build().pushEvent(payload);

            expect(result.ok).toBe(false);
            expect(result.error).toContain(String(status));
        },
    );

    it('reports a network error as not ok', async () => {
        fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));

        const result = await build().pushEvent(payload);

        expect(result).toEqual({ ok: false, error: 'ECONNREFUSED' });
    });

    it('reports not ok without calling fetch when sync is disabled', async () => {
        const result = await build({ enabled: false }).pushEvent(payload);

        expect(result.ok).toBe(false);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
