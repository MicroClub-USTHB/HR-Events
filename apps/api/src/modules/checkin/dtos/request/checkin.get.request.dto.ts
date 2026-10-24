import { z } from 'zod';

/**
 * Validates the route params that address one checkin.
 * @public
 */
export const CheckinGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one checkin.
 * @public
 */
export type CheckinGetRequestDto = z.infer<typeof CheckinGetRequestSchema>;
