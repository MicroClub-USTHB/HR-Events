import { z } from 'zod';
import { StaffCreateRequestSchema } from '@modules/staff/dtos/request/staff.create.request.dto';

/**
 * Validates the body for changing the department of a staff record.
 * @public
 */
export const StaffUpdateRequestSchema = StaffCreateRequestSchema.pick({
    department: true,
});

/**
 * Body for changing the department of a staff record.
 * @public
 */
export type StaffUpdateRequestDto = z.infer<typeof StaffUpdateRequestSchema>;
