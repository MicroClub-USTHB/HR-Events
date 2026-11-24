import type { NestExpressApplication } from '@nestjs/platform-express';

/**
 * Trusts the given number of reverse-proxy hops (Caddy = 1), so `req.ip`, the
 * throttler and the logs see the visitor instead of the proxy. 0 trusts no
 * proxy: a client-sent X-Forwarded-For is then ignored.
 */
export function setupTrustProxy(
    app: NestExpressApplication,
    hops: number,
): void {
    app.set('trust proxy', hops);
}
