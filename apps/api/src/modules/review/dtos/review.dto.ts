import { z } from 'zod';

const ReviewOutcomeSchema = z.enum(['accepted', 'waitlisted', 'rejected']);
const ReviewSourceSchema = z.enum(['review', 'direct_add']);

/**
 * Shapes a recorded review decision on the wire.
 * @public
 */
export const ReviewSchema = z.object({
    decisionId: z.uuid(),
    eventId: z.uuid(),
    eventPersonId: z.uuid(),
    submissionId: z.uuid().nullable(),
    outcome: ReviewOutcomeSchema,
    reason: z.string().nullable(),
    source: ReviewSourceSchema,
    decidedBy: z.string(),
    decidedAt: z.iso.datetime(),
});

/**
 * Review decision as it appears on the wire.
 * @public
 */
export type ReviewDto = z.infer<typeof ReviewSchema>;

/**
 * Response of a decision: the decision plus the stage the event person now
 * sits at.
 * @public
 */
export const ReviewDecideResponseSchema = ReviewSchema.extend({
    stageId: z.uuid(),
});

/**
 * Decision response as it appears on the wire.
 * @public
 */
export type ReviewDecideResponseDto = z.infer<
    typeof ReviewDecideResponseSchema
>;

/**
 * Why one bulk item failed: the error-envelope fields.
 * @public
 */
export const ReviewBulkItemErrorSchema = z.object({
    module: z.string(),
    statusCode: z.number().int(),
    statusCodeKey: z.string(),
    httpStatus: z.number().int(),
    message: z.string(),
});

/**
 * Why one bulk item failed as it appears on the wire.
 * @public
 */
export type ReviewBulkItemErrorDto = z.infer<typeof ReviewBulkItemErrorSchema>;

/**
 * One positional result of a bulk decision.
 * @public
 */
export const ReviewBulkItemResultSchema = z.object({
    ok: z.boolean(),
    decision: ReviewDecideResponseSchema.optional(),
    error: ReviewBulkItemErrorSchema.optional(),
});

/**
 * Result of one bulk item as it appears on the wire.
 * @public
 */
export type ReviewBulkItemResultDto = z.infer<
    typeof ReviewBulkItemResultSchema
>;

/**
 * Response of a bulk decision.
 * @public
 */
export const ReviewBulkResultSchema = z.object({
    results: z.array(ReviewBulkItemResultSchema),
});

/**
 * Bulk response as it appears on the wire.
 * @public
 */
export type ReviewBulkResultDto = z.infer<typeof ReviewBulkResultSchema>;

/**
 * One positional result of a reopen: the stage the person is back at, or why it failed.
 * @public
 */
export const ReviewReopenItemResultSchema = z.object({
    ok: z.boolean(),
    eventPersonId: z.uuid().optional(),
    stageId: z.uuid().optional(),
    error: ReviewBulkItemErrorSchema.optional(),
});

/**
 * Result of one reopen item as it appears on the wire.
 * @public
 */
export type ReviewReopenItemResultDto = z.infer<
    typeof ReviewReopenItemResultSchema
>;

/**
 * Response of a reopen.
 * @public
 */
export const ReviewReopenResultSchema = z.object({
    results: z.array(ReviewReopenItemResultSchema),
});

/**
 * Reopen response as it appears on the wire.
 * @public
 */
export type ReviewReopenResultDto = z.infer<typeof ReviewReopenResultSchema>;
