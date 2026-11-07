import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff identity mismatch list. Unresolved ones by default.
 * @public
 */
export const PersonIdentityMismatchListRequestSchema =
    PaginationOffsetQuerySchema.extend({
        eventId: z.uuid(),
        resolved: z
            .enum(['true', 'false'])
            .default('false')
            .transform(value => value === 'true'),
    });

/**
 * Query of the staff identity mismatch list.
 * @public
 */
export type PersonIdentityMismatchListRequestDto = z.infer<
    typeof PersonIdentityMismatchListRequestSchema
>;
