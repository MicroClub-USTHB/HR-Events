import { z } from 'zod';

/**
 * Shapes a staff record on the wire (ISO-8601 dates).
 * @public
 */
export const StaffSchema = z.object({
    id: z.uuid(),
    eventId: z.uuid(),
    discordId: z.string(),
    department: z.string(),
    archivedAt: z.iso.datetime().nullable(),
});

/**
 * Staff record as it appears on the wire.
 * @public
 */
export type StaffDto = z.infer<typeof StaffSchema>;
