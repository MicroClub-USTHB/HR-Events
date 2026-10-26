import { z } from 'zod';

/**
 * Validates the route params that address one event phase: get, update and delete.
 * @public
 */
export const EventPhaseGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one event phase.
 * @public
 */
export type EventPhaseGetRequestDto = z.infer<
    typeof EventPhaseGetRequestSchema
>;
