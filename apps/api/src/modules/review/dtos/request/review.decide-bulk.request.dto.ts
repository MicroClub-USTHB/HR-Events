import { z } from 'zod';
import { ReviewBulkMaxItems } from '@modules/review/constants/review.constant';
import { ReviewDecideRequestSchema } from '@modules/review/dtos/request/review.decide.request.dto';

/**
 * Validates the body of a bulk decision: one entry per person, each item
 * decided on its own.
 * @public
 */
export const ReviewDecideBulkRequestSchema = z.object({
    items: z.array(ReviewDecideRequestSchema).min(1).max(ReviewBulkMaxItems),
});

/**
 * Body of a bulk decision.
 * @public
 */
export type ReviewDecideBulkRequestDto = z.infer<
    typeof ReviewDecideBulkRequestSchema
>;
