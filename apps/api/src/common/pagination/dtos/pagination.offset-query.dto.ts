import { z } from 'zod';
import {
    PaginationDefaultPage,
    PaginationDefaultPageSize,
    PaginationMaxPageSize,
} from '@common/pagination/constants/pagination.constant';

/**
 * Validates the offset pagination query shared by every list endpoint.
 * @public
 */
export const PaginationOffsetQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(PaginationDefaultPage),
    pageSize: z.coerce
        .number()
        .int()
        .min(1)
        .max(PaginationMaxPageSize)
        .default(PaginationDefaultPageSize),
});

/**
 * Offset pagination query.
 * @public
 */
export type PaginationOffsetQueryDto = z.infer<
    typeof PaginationOffsetQuerySchema
>;
