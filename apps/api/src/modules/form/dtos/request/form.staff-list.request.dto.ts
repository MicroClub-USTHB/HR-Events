import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff form list.
 * @public
 */
export const FormStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {},
);

/**
 * Query of the staff form list.
 * @public
 */
export type FormStaffListRequestDto = z.infer<
    typeof FormStaffListRequestSchema
>;
