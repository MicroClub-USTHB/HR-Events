import { z } from 'zod';

/**
 * Shapes a team on the wire.
 * @public
 */
export const TeamSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Team as it appears on the wire.
 * @public
 */
export type TeamDto = z.infer<typeof TeamSchema>;
