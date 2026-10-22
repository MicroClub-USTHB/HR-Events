import { z } from 'zod';
import {
    EventDescriptionMaxLength,
    EventLocationMaxLength,
    EventNameMaxLength,
} from '@modules/event/constants/event.constant';

/**
 * Validates the body for creating an event.
 * @public
 */
export const EventCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(EventNameMaxLength),
    startsAt: z.iso.datetime().transform(value => new Date(value)),
    endsAt: z.iso.datetime().transform(value => new Date(value)),
    location: z.string().trim().min(1).max(EventLocationMaxLength),
    description: z.string().trim().max(EventDescriptionMaxLength).default(''),
    isTeamBased: z.boolean().default(false),
});

/**
 * Body for creating an event.
 * @public
 */
export type EventCreateRequestDto = z.infer<typeof EventCreateRequestSchema>;
