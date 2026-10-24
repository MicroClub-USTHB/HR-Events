import { z } from 'zod';

/**
 * Validates the route params that address one submission.
 * @public
 */
export const SubmissionGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one submission.
 * @public
 */
export type SubmissionGetRequestDto = z.infer<
    typeof SubmissionGetRequestSchema
>;
