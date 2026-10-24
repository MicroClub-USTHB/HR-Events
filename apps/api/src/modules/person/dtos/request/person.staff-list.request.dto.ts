import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff person list.
 * @public
 */
export const PersonStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {},
);

/**
 * Query of the staff person list.
 * @public
 */
export type PersonStaffListRequestDto = z.infer<
    typeof PersonStaffListRequestSchema
>;
