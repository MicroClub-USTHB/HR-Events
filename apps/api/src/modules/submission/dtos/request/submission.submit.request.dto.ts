import { z } from 'zod';
import {
    FormSlugMaxLength,
    FormSlugPattern,
} from '@modules/form/constants/form.constant';

/**
 * Validates the param for public submission by slug.
 * @public
 */
export const SubmissionSubmitParamSchema = z.object({
    slug: z.string().max(FormSlugMaxLength).regex(FormSlugPattern),
});

/**
 * Param for public submission by slug.
 * @public
 */
export type SubmissionSubmitParamDto = z.infer<
    typeof SubmissionSubmitParamSchema
>;

/**
 * Validates the request body for public answers submission.
 * @public
 */
export const SubmissionSubmitBodySchema = z.object({
    answers: z.record(z.string(), z.unknown()),
});

/**
 * Request body for public answers submission.
 * @public
 */
export type SubmissionSubmitBodyDto = z.infer<
    typeof SubmissionSubmitBodySchema
>;
