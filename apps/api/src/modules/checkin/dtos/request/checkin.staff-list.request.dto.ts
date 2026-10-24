import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff checkin list.
 * @public
 */
export const CheckinStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {},
);

/**
 * Query of the staff checkin list.
 * @public
 */
export type CheckinStaffListRequestDto = z.infer<
    typeof CheckinStaffListRequestSchema
>;
