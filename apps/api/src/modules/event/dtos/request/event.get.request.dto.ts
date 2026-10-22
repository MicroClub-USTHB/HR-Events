import { z } from 'zod';

/**
 * Validates the route params that address one event.
 * @public
 */
export const EventGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one event.
 * @public
 */
export type EventGetRequestDto = z.infer<typeof EventGetRequestSchema>;
