import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff team list.
 * @public
 */
export const TeamStaffListRequestSchema = PaginationOffsetQuerySchema.extend({
    eventId: z.uuid(),
});

/**
 * Query of the staff team list.
 * @public
 */
export type TeamStaffListRequestDto = z.infer<
    typeof TeamStaffListRequestSchema
>;
