import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';

/**
 * Validates the query of the staff submission list.
 * @public
 */
export const SubmissionStaffListRequestSchema =
    PaginationOffsetQuerySchema.extend({
        formId: z.uuid(),
        search: z.string().trim().max(100).optional(),
        current: z
            .enum(['true', 'false'])
            .transform(value => value === 'true')
            .optional(),
        linked: z
            .enum(['true', 'false'])
            .transform(value => value === 'true')
            .optional(),
        stageId: z.uuid().optional(),
        teamId: z.uuid().optional(),
        dateFrom: z.iso
            .datetime()
            .transform(val => new Date(val))
            .optional(),
        dateTo: z.iso
            .datetime()
            .transform(val => new Date(val))
            .optional(),
    }).refine(
        query =>
            !query.dateFrom || !query.dateTo || query.dateFrom <= query.dateTo,
        { message: 'dateFrom must not be after dateTo', path: ['dateTo'] },
    );

/**
 * Query of the staff submission list.
 * @public
 */
export type SubmissionStaffListRequestDto = z.infer<
    typeof SubmissionStaffListRequestSchema
>;
