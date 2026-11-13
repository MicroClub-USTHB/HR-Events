import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff review-decision list.
 * @public
 */
export const ReviewStaffListRequestSchema = PaginationOffsetQuerySchema.extend({
    eventId: z.uuid().optional(),
    eventPersonId: z.uuid().optional(),
});

/**
 * Query of the staff review-decision list.
 * @public
 */
export type ReviewStaffListRequestDto = z.infer<
    typeof ReviewStaffListRequestSchema
>;
