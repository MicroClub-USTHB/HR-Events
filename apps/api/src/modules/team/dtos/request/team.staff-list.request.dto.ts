import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';
import { EnumTeamKind } from '@modules/team/enums/team.kind.enum';

/**
 * Validates the query of the staff team list.
 * @public
 */
export const TeamStaffListRequestSchema = PaginationOffsetQuerySchema.extend({
    eventId: z.uuid(),
    kind: z.enum(EnumTeamKind).optional(),
});

/**
 * Query of the staff team list.
 * @public
 */
export type TeamStaffListRequestDto = z.infer<
    typeof TeamStaffListRequestSchema
>;
