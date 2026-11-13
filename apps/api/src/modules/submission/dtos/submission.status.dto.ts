import { z } from 'zod';

/**
 * Validates registration outbox status on the wire.
 * @public
 */
export const SubmissionStatusSchema = z.object({
    formId: z.string().uuid(),
    waitingCount: z.number().int().nonnegative(),
    lastError: z.string().nullable(),
    webhookInactive: z.boolean(),
    lastPulledAt: z.string().nullable(),
});

/**
 * Registration outbox status shape on the wire.
 * @public
 */
export type SubmissionStatusDto = z.infer<typeof SubmissionStatusSchema>;
