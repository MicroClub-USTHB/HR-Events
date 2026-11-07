import { z } from 'zod';

/**
 * Shapes a person on the wire (global identity reused across events).
 * @public
 */
export const PersonSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
    discordId: z.string().nullable(),
    organization: z.string().nullable(),
    phone: z.string().nullable(),
});

/**
 * Person as it appears on the wire.
 * @public
 */
export type PersonDto = z.infer<typeof PersonSchema>;
