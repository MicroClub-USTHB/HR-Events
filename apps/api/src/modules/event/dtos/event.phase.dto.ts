import { z } from 'zod';

/**
 * Shapes an event phase on the wire.
 * @public
 */
export const EventPhaseSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    position: z.number().int(),
});

/**
 * Event phase as it appears on the wire.
 * @public
 */
export type EventPhaseDto = z.infer<typeof EventPhaseSchema>;
