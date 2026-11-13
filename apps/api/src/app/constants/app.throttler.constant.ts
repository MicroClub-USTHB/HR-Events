import type { ExecutionContext } from '@nestjs/common';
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
        getTracker: (req: Record<string, unknown>): string => {
            const reqWithIp = req as {
                ips?: string[];
                ip?: string;
                params?: Record<string, string>;
            };
            const ip = reqWithIp.ips?.length ? reqWithIp.ips[0] : reqWithIp.ip;
            const slug = reqWithIp.params?.slug;
            return slug ? `${ip}:${slug}` : (ip ?? 'unknown');
        },
        skipIf: (context: ExecutionContext): boolean =>
            !(
                Reflect.getMetadata(AppPublicMetaKey, context.getHandler()) ??
                Reflect.getMetadata(AppPublicMetaKey, context.getClass())
            ),
    },
];
