import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff person-type list.
 * @public
 */
export const PersonTypeStaffListRequestSchema =
    PaginationOffsetQuerySchema.extend({});

/**
 * Query of the staff person-type list.
 * @public
 */
export type PersonTypeStaffListRequestDto = z.infer<
    typeof PersonTypeStaffListRequestSchema
>;
