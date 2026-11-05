import { z } from 'zod';
import {
    StaffDepartmentMaxLength,
    StaffDiscordIdPattern,
} from '@modules/staff/constants/staff.constant';

/**
 * Validates the body for adding a club member to an event's staff.
 * @public
 */
export const StaffCreateRequestSchema = z.object({
    eventId: z.uuid(),
    discordId: z.string().regex(StaffDiscordIdPattern),
    department: z.string().trim().min(1).max(StaffDepartmentMaxLength),
});

/**
 * Body for adding a club member to an event's staff.
 * @public
 */
export type StaffCreateRequestDto = z.infer<typeof StaffCreateRequestSchema>;
