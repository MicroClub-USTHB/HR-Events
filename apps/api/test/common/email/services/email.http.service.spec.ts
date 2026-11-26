import type { ConfigService } from '@nestjs/config';
import { EmailHttpService } from '@common/email/services/email.http.service';
import type { IEmailConfig } from '@configs/email.config';

const config: IEmailConfig = {
    provider: 'http',
    from: 'microclub <noreply@bortocall.com>',
    http: {
        apiKey: 'http_test_key',
        baseUrl: 'https://email-api.test/v1',
        timeoutMs: 5000,
    },
};

function build(): EmailHttpService {
    return new EmailHttpService({
        getOrThrow: () => config,
    } as unknown as ConfigService);
}

const options = {
    to: 'person@example.com',
    subject: 'You are in',
    html: '<p>Hi</p>',
};

describe('EmailHttpService', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function accept(body: object, status = 202): void {
        fetchMock.mockResolvedValue(
            new Response(JSON.stringify(body), { status }),
        );
    }

    it('POSTs a transactional message with the bearer key', async () => {
        accept({
            message_id: 'm-1',
            accepted: ['person@example.com'],
            suppressed: [],
        });

        const result = await build().send({
            ...options,
            idempotencyKey: 'send-42',
        });

        expect(result).toEqual({ success: true, messageId: 'm-1' });
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://email-api.test/v1/messages');
        expect(init.method).toBe('POST');
        expect(init.headers).toMatchObject({
            Authorization: 'Bearer http_test_key',
            'Content-Type': 'application/json',
        });
        expect(JSON.parse(init.body as string)).toEqual({
            from: 'microclub <noreply@bortocall.com>',
            to: ['person@example.com'],
            subject: 'You are in',
            html: '<p>Hi</p>',
            category: 'transactional',
            idempotency_key: 'send-42',
        });
    });

    it('omits the idempotency key when none is given', async () => {
        accept({
            message_id: 'm-2',
            accepted: ['person@example.com'],
            suppressed: [],
        });

        await build().send(options);

        const body = JSON.parse(
            (fetchMock.mock.calls[0] as [string, RequestInit])[1]
                .body as string,
        ) as Record<string, unknown>;
        expect(body).not.toHaveProperty('idempotency_key');
    });

    it('sends attachments as base64 and marks cid ones inline', async () => {
        accept({
            message_id: 'm-3',
            accepted: ['person@example.com'],
            suppressed: [],
        });

        await build().send({
            ...options,
            attachments: [
                {
                    filename: 'qr.png',
                    content: Buffer.from('PNGDATA'),
                    contentType: 'image/png',
                    contentId: 'qr',
                },
                { filename: 'note.txt', content: 'plain text' },
            ],
        });

        const body = JSON.parse(
            (fetchMock.mock.calls[0] as [string, RequestInit])[1]
                .body as string,
        ) as { attachments: Record<string, unknown>[] };
        expect(body.attachments).toEqual([
            {
                filename: 'qr.png',
                content: Buffer.from('PNGDATA').toString('base64'),
                content_type: 'image/png',
                inline: true,
                content_id: 'qr',
            },
            {
                filename: 'note.txt',
                content: Buffer.from('plain text').toString('base64'),
                inline: false,
            },
        ]);
    });

    it('reports a suppressed recipient as not sent', async () => {
        accept({
            message_id: 'm-4',
            accepted: [],
            suppressed: ['person@example.com'],
        });

        expect(await build().send(options)).toEqual({ success: false });
    });

    it('throws with the status and the error code, never the key or address', async () => {
        accept(
            { code: 'unverified_sender', message: 'from is not verified' },
            422,
        );

        const failure = build().send(options);

        await expect(failure).rejects.toThrow(
            'Email API responded HTTP 422 (unverified_sender)',
        );
        await failure.catch((error: Error) => {
            expect(error.message).not.toContain('http_test_key');
            expect(error.message).not.toContain('person@example.com');
        });
    });

    it('throws on a non-JSON error body with just the status', async () => {
        fetchMock.mockResolvedValue(
            new Response('<html>bad gateway</html>', { status: 502 }),
        );

        await expect(build().send(options)).rejects.toThrow(
            'Email API responded HTTP 502',
        );
    });

    it('throws a safe message on a network error', async () => {
        fetchMock.mockRejectedValue(new Error('connect ECONNREFUSED'));

        await expect(build().send(options)).rejects.toThrow(
            'Email API request failed: connect ECONNREFUSED',
        );
    });
});
