import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff layout template list.
 * @public
 */
export const DiscordLayoutStaffListRequestSchema =
    PaginationOffsetQuerySchema.extend({});

/**
 * Query of the staff layout template list.
 * @public
 */
export type DiscordLayoutStaffListRequestDto = z.infer<
    typeof DiscordLayoutStaffListRequestSchema
>;
