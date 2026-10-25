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
        skipIf: (context: ExecutionContext): boolean =>
            !(
                Reflect.getMetadata(AppPublicMetaKey, context.getHandler()) ??
                Reflect.getMetadata(AppPublicMetaKey, context.getClass())
            ),
    },
];
