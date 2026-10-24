import { z } from 'zod';

/**
 * Shapes a person on the wire.
 * @public
 */
export const PersonSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Person as it appears on the wire.
 * @public
 */
export type PersonDto = z.infer<typeof PersonSchema>;
