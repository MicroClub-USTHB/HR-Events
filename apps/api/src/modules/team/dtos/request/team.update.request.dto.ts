import { z } from 'zod';
import { TeamCreateRequestSchema } from '@modules/team/dtos/request/team.create.request.dto';

/**
 * Validates the optional patch fields of one team.
 * @public
 */
export const TeamUpdateRequestSchema = TeamCreateRequestSchema.omit({
    eventId: true,
})
    .partial()
    .extend({
        description: TeamCreateRequestSchema.shape.description
            .removeDefault()
            .optional(),
    });

/**
 * Patch fields of one team; missing fields stay untouched.
 * @public
 */
export type TeamUpdateRequestDto = z.infer<typeof TeamUpdateRequestSchema>;
