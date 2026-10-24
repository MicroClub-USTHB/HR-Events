import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff review list.
 * @public
 */
export const ReviewStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {},
);

/**
 * Query of the staff review list.
 * @public
 */
export type ReviewStaffListRequestDto = z.infer<
    typeof ReviewStaffListRequestSchema
>;
