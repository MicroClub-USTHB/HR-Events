import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff attendance list: one event, paged.
 * @public
 */
export const CheckinStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {
        eventId: z.uuid(),
    },
);

/**
 * Query of the staff attendance list.
 * @public
 */
export type CheckinStaffListRequestDto = z.infer<
    typeof CheckinStaffListRequestSchema
>;
