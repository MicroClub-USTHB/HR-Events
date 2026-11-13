import { z } from 'zod';

/**
 * Shapes a submission on the wire.
 * @public
 */
export const SubmissionSchema = z.object({
    id: z.string().uuid(),
    formId: z.string().uuid(),
    mcidSubmissionId: z.string(),
    clientRef: z.string(),
    receivedAt: z.string(),
    ingestedAt: z.string(),
    submitterEmail: z.string().nullable(),
    submitterDiscordId: z.string().nullable(),
    eventPersonId: z.string().nullable(),
    isCurrent: z.boolean(),
    unlinkedReason: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Submission as it appears on the wire.
 * @public
 */
export type SubmissionDto = z.infer<typeof SubmissionSchema>;
