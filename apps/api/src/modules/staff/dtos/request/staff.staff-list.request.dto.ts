import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';
import { StaffDepartmentMaxLength } from '@modules/staff/constants/staff.constant';

/**
 * Validates the query of the staff record list.
 * @public
 */
export const StaffStaffListRequestSchema = PaginationOffsetQuerySchema.extend({
    eventId: z.uuid(),
    department: z
        .string()
        .trim()
        .min(1)
        .max(StaffDepartmentMaxLength)
        .optional(),
    search: z.string().trim().min(1).max(32).optional(),
});

/**
 * Query of the staff record list.
 * @public
 */
export type StaffStaffListRequestDto = z.infer<
    typeof StaffStaffListRequestSchema
>;
