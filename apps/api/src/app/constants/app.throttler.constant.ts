import type { ExecutionContext } from '@nestjs/common';
import { normalizeIp } from '@nestjs/throttler';
import type { ThrottlerOptions } from '@nestjs/throttler';
import { AppPublicMetaKey } from '@app/constants/app.constant';

/**
 * Named throttler policies, registered globally in `AppModule`.
 * `default` guards every route; `public` is the stricter policy and only
 * applies to routes marked `@AppPublic()`.
 * @public
 */
export const AppThrottlers: ThrottlerOptions[] = [
    { name: 'default', ttl: 60000, limit: 100 },
    {
        name: 'public',
        ttl: 60000,
        limit: 30,
        // Per IP and per form: a slug route gets its own budget per caller.
        // normalizeIp groups an IPv6 /64, as the default tracker does.
        getTracker: (req: Record<string, unknown>): string => {
            const { ip, params } = req as {
                ip?: string;
                params?: Record<string, string>;
            };
            const tracker = ip ? normalizeIp(ip) : 'unknown';
            return params?.slug ? `${tracker}:${params.slug}` : tracker;
        },
        skipIf: (context: ExecutionContext): boolean =>
            !(
                Reflect.getMetadata(AppPublicMetaKey, context.getHandler()) ??
                Reflect.getMetadata(AppPublicMetaKey, context.getClass())
            ),
    },
];
