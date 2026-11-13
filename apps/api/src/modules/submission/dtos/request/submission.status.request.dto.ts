import { z } from 'zod';

/**
 * Validates the param for reading form outbox status by form ID.
 * @public
 */
export const SubmissionStatusParamSchema = z.object({
    formId: z.string().uuid(),
});

/**
 * Param for reading form outbox status by form ID.
 * @public
 */
export type SubmissionStatusParamDto = z.infer<
    typeof SubmissionStatusParamSchema
>;
