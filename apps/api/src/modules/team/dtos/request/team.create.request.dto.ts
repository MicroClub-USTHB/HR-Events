import { z } from 'zod';
import {
    TeamDescriptionMaxLength,
    TeamNameMaxLength,
} from '@modules/team/constants/team.constant';

/**
 * Validates the body for creating a team.
 * @public
 */
export const TeamCreateRequestSchema = z.object({
    eventId: z.uuid(),
    name: z.string().trim().min(1).max(TeamNameMaxLength),
    description: z.string().trim().max(TeamDescriptionMaxLength).default(''),
});

/**
 * Body for creating a team.
 * @public
 */
export type TeamCreateRequestDto = z.infer<typeof TeamCreateRequestSchema>;
