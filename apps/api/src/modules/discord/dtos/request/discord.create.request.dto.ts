import { z } from 'zod';
import { DiscordNameMaxLength } from '@modules/discord/constants/discord.constant';

/**
 * Validates the body for creating a discord.
 * @public
 */
export const DiscordCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(DiscordNameMaxLength),
});

/**
 * Body for creating a discord.
 * @public
 */
export type DiscordCreateRequestDto = z.infer<
    typeof DiscordCreateRequestSchema
>;
