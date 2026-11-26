import { z } from 'zod';

/**
 * Shapes a person type on the wire (ISO-8601 dates).
 * @public
 */
export const PersonTypeSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    isBuiltin: z.boolean(),
    archivedAt: z.iso.datetime().nullable(),
});

/**
 * Person type as it appears on the wire.
 * @public
 */
export type PersonTypeDto = z.infer<typeof PersonTypeSchema>;
