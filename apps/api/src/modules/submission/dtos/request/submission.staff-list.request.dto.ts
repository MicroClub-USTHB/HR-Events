import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff submission list.
 * @public
 */
export const SubmissionStaffListRequestSchema =
    PaginationOffsetQuerySchema.extend({});

/**
 * Query of the staff submission list.
 * @public
 */
export type SubmissionStaffListRequestDto = z.infer<
    typeof SubmissionStaffListRequestSchema
>;
