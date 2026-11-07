import { z } from 'zod';

/**
 * Validates the body for setting or clearing an event person's team.
 * @public
 */
export const EventPersonAssignTeamRequestSchema = z.object({
    teamId: z.uuid().nullable(),
});

/**
 * Body for setting or clearing an event person's team.
 * @public
 */
export type EventPersonAssignTeamRequestDto = z.infer<
    typeof EventPersonAssignTeamRequestSchema
>;
