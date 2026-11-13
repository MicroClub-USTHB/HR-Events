import { z } from 'zod';
import {
    SubmissionReasonMaxLength,
    SubmissionRefMaxLength,
} from '@modules/submission/constants/submission.constant';

/**
 * Validates the body for creating a submission.
 * @public
 */
export const SubmissionCreateRequestSchema = z.object({
    formId: z.uuid(),
    mcidSubmissionId: z.string().trim().min(1).max(SubmissionRefMaxLength),
    clientRef: z.string().trim().min(1).max(SubmissionRefMaxLength),
    receivedAt: z.iso.datetime().transform(value => new Date(value)),
    submitterEmail: z.string().email().nullable().optional(),
    submitterDiscordId: z
        .string()
        .trim()
        .max(SubmissionRefMaxLength)
        .nullable()
        .optional(),
    eventPersonId: z.uuid().nullable().optional(),
    isCurrent: z.boolean().default(true),
    unlinkedReason: z
        .string()
        .trim()
        .max(SubmissionReasonMaxLength)
        .nullable()
        .optional(),
});

/**
 * Body for creating a submission.
 * @public
 */
export type SubmissionCreateRequestDto = z.infer<
    typeof SubmissionCreateRequestSchema
>;
