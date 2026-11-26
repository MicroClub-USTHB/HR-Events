import { z } from 'zod';

/**
 * Shapes an event on the wire (ISO-8601 dates).
 * @public
 */
export const EventSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
    location: z.string(),
    description: z.string(),
    phaseId: z.uuid().nullable(),
    createdBy: z.string().nullable(),
    archivedAt: z.iso.datetime().nullable(),
});

/**
 * Event as it appears on the wire.
 * @public
 */
export type EventDto = z.infer<typeof EventSchema>;
