import { z } from 'zod';

/**
 * Validates the route params that address one review.
 * @public
 */
export const ReviewGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one review.
 * @public
 */
export type ReviewGetRequestDto = z.infer<typeof ReviewGetRequestSchema>;
