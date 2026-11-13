import { z } from 'zod';

/**
 * Validates the body for creating a submission.
 * @public
 */
export const SubmissionCreateRequestSchema = z.object({
    formId: z.string().uuid(),
    mcidSubmissionId: z.string(),
    clientRef: z.string(),
    receivedAt: z.iso.datetime().transform(value => new Date(value)),
    submitterEmail: z.string().email().nullable().optional(),
    submitterDiscordId: z.string().nullable().optional(),
    eventPersonId: z.string().uuid().nullable().optional(),
    isCurrent: z.boolean().default(true),
    unlinkedReason: z.string().nullable().optional(),
});

/**
 * Body for creating a submission.
 * @public
 */
export type SubmissionCreateRequestDto = z.infer<
    typeof SubmissionCreateRequestSchema
>;
