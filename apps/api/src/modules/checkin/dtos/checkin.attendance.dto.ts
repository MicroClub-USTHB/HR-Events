import { z } from 'zod';
import { CheckinPersonSchema } from '@modules/checkin/dtos/checkin.person.dto';

/**
 * Shapes one attendance entry of an event: the active token (never the token
 * string itself) and who the person is.
 * @public
 */
export const CheckinAttendanceSchema = z.object({
    id: z.uuid(),
    eventPersonId: z.uuid(),
    eventId: z.uuid(),
    issuedAt: z.iso.datetime(),
    checkedInAt: z.iso.datetime().nullable(),
    checkedInBy: z.string().nullable(),
    person: CheckinPersonSchema,
});

/**
 * Attendance entry as it appears on the wire.
 * @public
 */
export type CheckinAttendanceDto = z.infer<typeof CheckinAttendanceSchema>;
