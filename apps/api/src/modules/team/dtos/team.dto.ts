import { z } from 'zod';

/**
 * Shapes a team on the wire (ISO-8601 dates).
 * @public
 */
export const TeamSchema = z.object({
    id: z.uuid(),
    eventId: z.uuid(),
    name: z.string(),
    description: z.string(),
    archivedAt: z.iso.datetime().nullable(),
    /** Null while the team waits for HR approval and stays off the registration form's list. */
    approvedAt: z.iso.datetime().nullable(),
});

/**
 * Team as it appears on the wire.
 * @public
 */
export type TeamDto = z.infer<typeof TeamSchema>;
