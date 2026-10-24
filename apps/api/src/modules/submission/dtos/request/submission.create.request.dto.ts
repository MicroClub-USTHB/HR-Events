import { z } from 'zod';
import { SubmissionNameMaxLength } from '@modules/submission/constants/submission.constant';

/**
 * Validates the body for creating a submission.
 * @public
 */
export const SubmissionCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(SubmissionNameMaxLength),
});

/**
 * Body for creating a submission.
 * @public
 */
export type SubmissionCreateRequestDto = z.infer<
    typeof SubmissionCreateRequestSchema
>;
