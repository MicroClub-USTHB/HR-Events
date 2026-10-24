import { z } from 'zod';
import { EnumEventRegistrationStatus } from '@modules/event/enums/event.registration-status.enum';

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
    isTeamBased: z.boolean(),
    discordInviteUrl: z.string().nullable(),
    registrationStatus: z.enum(EnumEventRegistrationStatus),
    archivedAt: z.iso.datetime().nullable(),
});

/**
 * Event as it appears on the wire.
 * @public
 */
export type EventDto = z.infer<typeof EventSchema>;
