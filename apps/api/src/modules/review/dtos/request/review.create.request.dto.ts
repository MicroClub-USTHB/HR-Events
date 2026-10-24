import { z } from 'zod';
import { ReviewNameMaxLength } from '@modules/review/constants/review.constant';

/**
 * Validates the body for creating a review.
 * @public
 */
export const ReviewCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(ReviewNameMaxLength),
});

/**
 * Body for creating a review.
 * @public
 */
export type ReviewCreateRequestDto = z.infer<typeof ReviewCreateRequestSchema>;
