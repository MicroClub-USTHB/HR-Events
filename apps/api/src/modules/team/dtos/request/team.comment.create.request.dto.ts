import { z } from 'zod';
import { TeamCommentMaxLength } from '@modules/team/constants/team.constant';

/**
 * Validates the body for leaving a comment on a team.
 * @public
 */
export const TeamCommentCreateRequestSchema = z.object({
    body: z.string().trim().min(1).max(TeamCommentMaxLength),
});

/**
 * Body for leaving a comment on a team.
 * @public
 */
export type TeamCommentCreateRequestDto = z.infer<
    typeof TeamCommentCreateRequestSchema
>;
