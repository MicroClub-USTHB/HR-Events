import { z } from 'zod';

/**
 * Validates the param for triggering submission pull by form ID.
 * @public
 */
export const SubmissionPullParamSchema = z.object({
    formId: z.string().uuid(),
});

/**
 * Param for triggering submission pull by form ID.
 * @public
 */
export type SubmissionPullParamDto = z.infer<typeof SubmissionPullParamSchema>;
