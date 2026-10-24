import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff event list.
 * @public
 */
export const EventStaffListRequestSchema = PaginationOffsetQuerySchema.extend({
    includeArchived: z
        .enum(['true', 'false'])
        .default('false')
        .transform(value => value === 'true'),
});

/**
 * Query of the staff event list.
 * @public
 */
export type EventStaffListRequestDto = z.infer<
    typeof EventStaffListRequestSchema
>;
