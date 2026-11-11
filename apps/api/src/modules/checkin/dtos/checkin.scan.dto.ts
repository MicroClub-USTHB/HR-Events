import { z } from 'zod';
import { CheckinPersonSchema } from '@modules/checkin/dtos/checkin.person.dto';

/**
 * Shapes the answer of a scan: a flagged success with the arrival time and the person.
 * @public
 */
export const CheckinScanSchema = z.object({
    result: z.enum(['checked_in', 'already_checked_in']),
    alreadyCheckedIn: z.boolean(),
    checkedInAt: z.iso.datetime(),
    person: CheckinPersonSchema,
});

/**
 * Scan answer as it appears on the wire.
 * @public
 */
export type CheckinScanDto = z.infer<typeof CheckinScanSchema>;
