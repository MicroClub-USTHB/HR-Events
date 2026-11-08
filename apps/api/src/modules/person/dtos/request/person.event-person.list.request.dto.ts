import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';
import { PersonSearchMaxLength } from '@modules/person/constants/person.constant';

/**
 * Validates the query of the staff event person list.
 * @public
 */
export const EventPersonListRequestSchema = PaginationOffsetQuerySchema.extend({
    eventId: z.uuid(),
    workflowId: z.uuid().optional(),
    stageId: z.uuid().optional(),
    teamId: z.uuid().optional(),
    personTypeId: z.uuid().optional(),
    search: z.string().trim().max(PersonSearchMaxLength).optional(),
});

/**
 * Query of the staff event person list.
 * @public
 */
export type EventPersonListRequestDto = z.infer<
    typeof EventPersonListRequestSchema
>;
