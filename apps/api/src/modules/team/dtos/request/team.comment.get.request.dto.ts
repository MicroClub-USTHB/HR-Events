import { z } from 'zod';

/**
 * Validates the route params that address one team comment.
 * @public
 */
export const TeamCommentGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one team comment.
 * @public
 */
export type TeamCommentGetRequestDto = z.infer<
    typeof TeamCommentGetRequestSchema
>;
