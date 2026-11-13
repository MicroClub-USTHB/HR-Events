import { z } from 'zod';
import {
    SubmissionEventPersonSummarySchema,
    SubmissionPersonSummarySchema,
} from '@modules/submission/dtos/submission.list-item.dto';

/**
 * Wire shape of an individual answer with field definition on submission detail.
 * @public
 */
export const SubmissionDetailAnswerSchema = z.object({
    id: z.uuid(),
    fieldKey: z.string(),
    label: z.string(),
    type: z.string(),
    value: z.unknown(),
});

/**
 * Submission detail answer DTO.
 * @public
 */
export type SubmissionDetailAnswerDto = z.infer<
    typeof SubmissionDetailAnswerSchema
>;

/**
 * Wire shape of a previous submission in the person's submission history.
 * @public
 */
export const SubmissionHistoryItemSchema = z.object({
    id: z.uuid(),
    receivedAt: z.string(),
    isCurrent: z.boolean(),
    mcidSubmissionId: z.string(),
});

/**
 * Submission history item DTO.
 * @public
 */
export type SubmissionHistoryItemDto = z.infer<
    typeof SubmissionHistoryItemSchema
>;

/**
 * Wire shape of the full submission detail on the staff dashboard.
 * @public
 */
export const SubmissionDetailSchema = z.object({
    id: z.uuid(),
    formId: z.uuid(),
    mcidSubmissionId: z.string(),
    clientRef: z.string(),
    receivedAt: z.string(),
    ingestedAt: z.string(),
    submitterEmail: z.string().nullable(),
    submitterDiscordId: z.string().nullable(),
    eventPersonId: z.string().nullable(),
    isCurrent: z.boolean(),
    unlinkedReason: z.string().nullable(),
    person: SubmissionPersonSummarySchema.nullable(),
    eventPerson: SubmissionEventPersonSummarySchema.extend({
        stageId: z.string().nullable(),
        teamId: z.string().nullable(),
    }).nullable(),
    answers: z.array(SubmissionDetailAnswerSchema),
    history: z.array(SubmissionHistoryItemSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Submission detail as it appears on the wire.
 * @public
 */
export type SubmissionDetailDto = z.infer<typeof SubmissionDetailSchema>;
