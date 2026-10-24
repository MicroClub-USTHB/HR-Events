import { z } from 'zod';

/**
 * Shapes a checkin on the wire.
 * @public
 */
export const CheckinSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Checkin as it appears on the wire.
 * @public
 */
export type CheckinDto = z.infer<typeof CheckinSchema>;
