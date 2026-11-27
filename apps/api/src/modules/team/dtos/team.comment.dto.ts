import { z } from 'zod';

/**
 * Shapes an internal comment on a team.
 * @public
 */
export const TeamCommentSchema = z.object({
    id: z.uuid(),
    teamId: z.uuid(),
    authorDiscordId: z.string(),
    authorName: z.string(),
    body: z.string(),
    createdAt: z.string(),
});

/**
 * Team comment as it appears on the wire.
 * @public
 */
export type TeamCommentDto = z.infer<typeof TeamCommentSchema>;
