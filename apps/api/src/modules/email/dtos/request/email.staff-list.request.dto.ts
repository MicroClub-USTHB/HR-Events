import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff email list.
 * @public
 */
export const EmailStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {},
);

/**
 * Query of the staff email list.
 * @public
 */
export type EmailStaffListRequestDto = z.infer<
    typeof EmailStaffListRequestSchema
>;
