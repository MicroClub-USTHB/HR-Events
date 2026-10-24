import { z } from 'zod';

/**
 * Validates the route params that address one team.
 * @public
 */
export const TeamGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one team.
 * @public
 */
export type TeamGetRequestDto = z.infer<typeof TeamGetRequestSchema>;
