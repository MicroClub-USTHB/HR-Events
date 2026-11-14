import { z } from 'zod';

/**
 * Summary of the person linked to a submission on the wire.
 * @public
 */
export const SubmissionPersonSummarySchema = z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.string(),
    discordId: z.string().nullable(),
});

/**
 * Person summary DTO.
 * @public
 */
export type SubmissionPersonSummaryDto = z.infer<
    typeof SubmissionPersonSummarySchema
>;

/**
 * Summary of the event person linked to a submission on the wire.
 * @public
 */
export const SubmissionEventPersonSummarySchema = z.object({
    id: z.uuid(),
    stageName: z.string().nullable(),
    teamName: z.string().nullable(),
});

/**
 * Event person summary DTO.
 * @public
 */
export type SubmissionEventPersonSummaryDto = z.infer<
    typeof SubmissionEventPersonSummarySchema
>;

/**
 * Wire shape of a submission summary item in the staff responses list.
 * @public
 */
export const SubmissionListItemSchema = z.object({
    id: z.uuid(),
    formId: z.uuid(),
    receivedAt: z.string(),
    isCurrent: z.boolean(),
    submitterEmail: z.string().nullable(),
    submitterDiscordId: z.string().nullable(),
    unlinkedReason: z.string().nullable(),
    person: SubmissionPersonSummarySchema.nullable(),
    eventPerson: SubmissionEventPersonSummarySchema.nullable(),
    preview: z.record(z.string(), z.unknown()),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Submission list item as it appears on the wire.
 * @public
 */
export type SubmissionListItemDto = z.infer<typeof SubmissionListItemSchema>;
