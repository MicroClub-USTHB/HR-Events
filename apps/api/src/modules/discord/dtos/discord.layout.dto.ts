import { z } from 'zod';
import { DiscordLayoutDefinitionSchema } from '@modules/discord/dtos/discord.layout-definition.dto';

/**
 * Shapes a Discord layout template on the wire (ISO-8601 dates).
 * @public
 */
export const DiscordLayoutSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    definition: DiscordLayoutDefinitionSchema,
    updatedBy: z.string(),
    updatedAt: z.iso.datetime(),
});

/**
 * Discord layout template as it appears on the wire.
 * @public
 */
export type DiscordLayoutDto = z.infer<typeof DiscordLayoutSchema>;
