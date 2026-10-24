import { z } from 'zod';

/**
 * Shapes a discord on the wire.
 * @public
 */
export const DiscordSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Discord as it appears on the wire.
 * @public
 */
export type DiscordDto = z.infer<typeof DiscordSchema>;
