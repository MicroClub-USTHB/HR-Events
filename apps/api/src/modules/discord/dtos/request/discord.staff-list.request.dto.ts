import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff discord list.
 * @public
 */
export const DiscordStaffListRequestSchema = PaginationOffsetQuerySchema.extend(
    {},
);

/**
 * Query of the staff discord list.
 * @public
 */
export type DiscordStaffListRequestDto = z.infer<
    typeof DiscordStaffListRequestSchema
>;
