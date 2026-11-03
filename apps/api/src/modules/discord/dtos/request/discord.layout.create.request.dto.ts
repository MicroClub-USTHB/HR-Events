import { z } from 'zod';
import { DiscordLayoutNameMaxLength } from '@modules/discord/constants/discord.constant';
import { DiscordLayoutDefinitionSchema } from '@modules/discord/dtos/discord.layout-definition.dto';

/**
 * Validates the body for creating or replacing a layout template.
 * @public
 */
export const DiscordLayoutCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(DiscordLayoutNameMaxLength),
    definition: DiscordLayoutDefinitionSchema,
});

/**
 * Body for creating or replacing a layout template.
 * @public
 */
export type DiscordLayoutCreateRequestDto = z.infer<
    typeof DiscordLayoutCreateRequestSchema
>;
