import { z } from 'zod';

/**
 * Validates the route params that address the Discord state of one event.
 * @public
 */
export const DiscordGetRequestSchema = z.object({
    eventId: z.uuid(),
});

/**
 * Route params that address the Discord state of one event.
 * @public
 */
export type DiscordGetRequestDto = z.infer<typeof DiscordGetRequestSchema>;
