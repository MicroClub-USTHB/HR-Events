import { z } from 'zod';
import { EventPhaseNameMaxLength } from '@modules/event/constants/event.phase.constant';

/**
 * Validates the body for creating an event phase (also the rename body).
 * @public
 */
export const EventPhaseCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(EventPhaseNameMaxLength),
});

/**
 * Body for creating an event phase.
 * @public
 */
export type EventPhaseCreateRequestDto = z.infer<
    typeof EventPhaseCreateRequestSchema
>;
