import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff workflow list.
 * @public
 */
export const WorkflowStaffListRequestSchema =
    PaginationOffsetQuerySchema.extend({});

/**
 * Query of the staff workflow list.
 * @public
 */
export type WorkflowStaffListRequestDto = z.infer<
    typeof WorkflowStaffListRequestSchema
>;
