import { z } from 'zod';

/**
 * Who the scanned person is, as a volunteer sees it (never form answers).
 * @public
 */
export const CheckinPersonSchema = z.object({
    name: z.string(),
    type: z.string(),
    team: z.string().nullable(),
});

/**
 * Person of a scan or attendance entry as it appears on the wire.
 * @public
 */
export type CheckinPersonDto = z.infer<typeof CheckinPersonSchema>;
