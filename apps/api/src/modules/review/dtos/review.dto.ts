import { z } from 'zod';

/**
 * Shapes a review on the wire.
 * @public
 */
export const ReviewSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Review as it appears on the wire.
 * @public
 */
export type ReviewDto = z.infer<typeof ReviewSchema>;
