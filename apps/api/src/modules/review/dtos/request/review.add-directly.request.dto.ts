import { z } from 'zod';
import {
    ReviewDiscordIdPattern,
    ReviewEmailMaxLength,
    ReviewNameMaxLength,
    ReviewOrganizationMaxLength,
    ReviewReasonMaxLength,
} from '@modules/review/constants/review.constant';

/**
 * Validates the body of add-directly: HR puts a person on a workflow without
 * a form.
 * @public
 */
export const ReviewAddDirectlyRequestSchema = z.object({
    eventId: z.uuid(),
    workflowId: z.uuid(),
    name: z.string().trim().min(1).max(ReviewNameMaxLength),
    email: z.email().max(ReviewEmailMaxLength),
    discordId: z
        .string()
        .trim()
        .regex(ReviewDiscordIdPattern)
        .nullable()
        .optional(),
    organization: z
        .string()
        .trim()
        .max(ReviewOrganizationMaxLength)
        .nullable()
        .optional(),
    teamId: z.uuid().nullable().optional(),
    reason: z.string().trim().max(ReviewReasonMaxLength).nullable().optional(),
});

/**
 * Body of add-directly.
 * @public
 */
export type ReviewAddDirectlyRequestDto = z.infer<
    typeof ReviewAddDirectlyRequestSchema
>;
