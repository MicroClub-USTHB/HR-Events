import { z } from 'zod';
import { EnumTeamKind } from '@modules/team/enums/team.kind.enum';

/**
 * Shapes a team on the wire (ISO-8601 dates).
 * @public
 */
export const TeamSchema = z.object({
    id: z.uuid(),
    eventId: z.uuid(),
    name: z.string(),
    description: z.string(),
    kind: z.enum(EnumTeamKind),
    archivedAt: z.iso.datetime().nullable(),
});

/**
 * Team as it appears on the wire.
 * @public
 */
export type TeamDto = z.infer<typeof TeamSchema>;
