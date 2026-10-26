import { z } from 'zod';
import { EventCreateRequestSchema } from '@modules/event/dtos/request/event.create.request.dto';

/**
 * Validates the optional patch fields of one event.
 * @public
 */
export const EventUpdateRequestSchema =
    EventCreateRequestSchema.partial().extend({
        description: EventCreateRequestSchema.shape.description
            .removeDefault()
            .optional(),
    });

/**
 * Patch fields of one event; missing fields stay untouched.
 * @public
 */
export type EventUpdateRequestDto = z.infer<typeof EventUpdateRequestSchema>;
