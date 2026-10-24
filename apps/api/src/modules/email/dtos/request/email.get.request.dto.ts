import { z } from 'zod';

/**
 * Validates the route params that address one email.
 * @public
 */
export const EmailGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one email.
 * @public
 */
export type EmailGetRequestDto = z.infer<typeof EmailGetRequestSchema>;
