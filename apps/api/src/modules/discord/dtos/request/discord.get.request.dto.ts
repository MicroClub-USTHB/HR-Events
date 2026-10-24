import { z } from 'zod';

/**
 * Validates the route params that address one discord.
 * @public
 */
export const DiscordGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one discord.
 * @public
 */
export type DiscordGetRequestDto = z.infer<typeof DiscordGetRequestSchema>;
