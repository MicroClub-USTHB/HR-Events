import { z } from 'zod';

/**
 * Validates the route params that address one layout template: get, update and delete.
 * @public
 */
export const DiscordLayoutGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one layout template.
 * @public
 */
export type DiscordLayoutGetRequestDto = z.infer<
    typeof DiscordLayoutGetRequestSchema
>;
