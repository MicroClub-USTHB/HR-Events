import { z } from 'zod';

/**
 * Validates the response returned after public submission.
 * @public
 */
export const SubmitAnswersResponseSchema = z.object({
    received: z.literal(true),
});

/**
 * Public submission response shape.
 * @public
 */
export type SubmitAnswersResponseDto = z.infer<
    typeof SubmitAnswersResponseSchema
>;
