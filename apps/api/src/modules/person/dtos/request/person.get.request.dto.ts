import { z } from 'zod';

/**
 * Validates the route params that address one person.
 * @public
 */
export const PersonGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one person.
 * @public
 */
export type PersonGetRequestDto = z.infer<typeof PersonGetRequestSchema>;
