import { z } from 'zod';
import { ReviewReasonMaxLength } from '@modules/review/constants/review.constant';

/**
 * Validates the body of one review decision: exactly one of `eventPersonId`
 * or `submissionId` addresses the person under review.
 * @public
 */
export const ReviewDecideRequestSchema = z
    .object({
        eventPersonId: z.uuid().optional(),
        submissionId: z.uuid().optional(),
        outcome: z.enum(['accepted', 'waitlisted', 'rejected']),
        reason: z
            .string()
            .trim()
            .max(ReviewReasonMaxLength)
            .nullable()
            .optional(),
        targetStageId: z.uuid().nullable().optional(),
    })
    .refine(
        data => Boolean(data.eventPersonId) !== Boolean(data.submissionId),
        { message: 'Provide exactly one of eventPersonId or submissionId' },
    );

/**
 * Body of one review decision.
 * @public
 */
export type ReviewDecideRequestDto = z.infer<typeof ReviewDecideRequestSchema>;
