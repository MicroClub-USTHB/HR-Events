import { z } from 'zod';
import {
    ReviewBulkMaxItems,
    ReviewReasonMaxLength,
} from '@modules/review/constants/review.constant';

/**
 * Validates the body of a reopen: the people sent back to review, each on its own.
 * @public
 */
export const ReviewReopenRequestSchema = z.object({
    items: z
        .array(
            z.object({
                eventPersonId: z.uuid(),
                reason: z
                    .string()
                    .trim()
                    .max(ReviewReasonMaxLength)
                    .nullable()
                    .optional(),
            }),
        )
        .min(1)
        .max(ReviewBulkMaxItems),
});

/**
 * Body of a reopen.
 * @public
 */
export type ReviewReopenRequestDto = z.infer<typeof ReviewReopenRequestSchema>;
