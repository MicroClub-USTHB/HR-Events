import {
    SIGNATURE_HEADER,
    parseSignatureHeader,
    signPayload,
    verifySignature,
} from '@common/mcid/utils/mcid.signature.util';

describe('mcid.signature.util', () => {
    const secret =
        'whsec_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const payload = JSON.stringify({ name: 'test', eventId: '123' });

    it('exports the correct signature header name', () => {
        expect(SIGNATURE_HEADER).toBe('x-mcid-signature');
    });

    it('signs payload with timestamp and hex hmac', () => {
        const header = signPayload(secret, payload, 1700000000);
        expect(header).toMatch(/^t=1700000000,v1=[0-9a-f]{64}$/);

        const parsed = parseSignatureHeader(header);
        expect(parsed).toEqual({
            timestamp: 1700000000,
            signature: expect.any(String),
        });
    });

    it('generates different signatures for different timestamps', () => {
        const sig1 = signPayload(secret, payload, 1700000001);
        const sig2 = signPayload(secret, payload, 1700000002);
        expect(sig1).not.toBe(sig2);
    });

    it('verifies a valid signature', () => {
        const now = new Date(1700000050 * 1000);
        const header = signPayload(secret, payload, 1700000000);

        const result = verifySignature({
            header,
            secret,
            rawBody: payload,
            toleranceSeconds: 300,
            now,
        });

        expect(result.ok).toBe(true);
    });

    it('rejects tampered body with SIGNATURE_MISMATCH', () => {
        const now = new Date(1700000050 * 1000);
        const header = signPayload(secret, payload, 1700000000);

        const result = verifySignature({
            header,
            secret,
            rawBody: JSON.stringify({ name: 'tampered' }),
            toleranceSeconds: 300,
            now,
        });

        expect(result).toEqual({ ok: false, reason: 'SIGNATURE_MISMATCH' });
    });

    it('rejects stale timestamp with STALE_TIMESTAMP', () => {
        const now = new Date(1700001000 * 1000); // 1000s later (tolerance is 300s)
        const header = signPayload(secret, payload, 1700000000);

        const result = verifySignature({
            header,
            secret,
            rawBody: payload,
            toleranceSeconds: 300,
            now,
        });

        expect(result).toEqual({ ok: false, reason: 'STALE_TIMESTAMP' });
    });

    it('rejects malformed header', () => {
        expect(
            verifySignature({
                header: undefined,
                secret,
                rawBody: payload,
            }),
        ).toEqual({ ok: false, reason: 'MALFORMED_HEADER' });

        expect(
            verifySignature({
                header: 'invalid_header',
                secret,
                rawBody: payload,
            }),
        ).toEqual({ ok: false, reason: 'MALFORMED_HEADER' });
    });
});
