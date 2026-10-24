import { z } from 'zod';
import { TeamNameMaxLength } from '@modules/team/constants/team.constant';

/**
 * Validates the body for creating a team.
 * @public
 */
export const TeamCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(TeamNameMaxLength),
});

/**
 * Body for creating a team.
 * @public
 */
export type TeamCreateRequestDto = z.infer<typeof TeamCreateRequestSchema>;
