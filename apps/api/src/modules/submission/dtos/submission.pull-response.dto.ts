import { z } from 'zod';

/**
 * Validates submission pull response on the wire.
 * @public
 */
export const SubmissionPullResponseSchema = z.object({
    formId: z.string().uuid(),
    newSubmissions: z.number().int().nonnegative(),
    skipped: z.number().int().nonnegative(),
    unlinked: z.number().int().nonnegative(),
    lastPulledAt: z.string(),
});

/**
 * Submission pull response shape on the wire.
 * @public
 */
export type SubmissionPullResponseDto = z.infer<
    typeof SubmissionPullResponseSchema
>;
