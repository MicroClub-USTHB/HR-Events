import { z } from 'zod';
import { EventSearchMaxLength } from '@modules/event/constants/event.constant';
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
    phaseId: z.uuid().optional(),
    search: z.string().trim().min(1).max(EventSearchMaxLength).optional(),
});

/**
 * Query of the staff event list.
 * @public
 */
export type EventStaffListRequestDto = z.infer<
    typeof EventStaffListRequestSchema
>;
