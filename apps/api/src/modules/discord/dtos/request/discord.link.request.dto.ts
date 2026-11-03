import { z } from 'zod';
import {
    DiscordInviteUrlPattern,
    DiscordSnowflakePattern,
} from '@modules/discord/constants/discord.constant';

/**
 * Validates the body for linking an existing Discord server to an event.
 * @public
 */
export const DiscordLinkRequestSchema = z.object({
    guildId: z.string().trim().regex(DiscordSnowflakePattern),
    inviteUrl: z
        .string()
        .trim()
        .regex(DiscordInviteUrlPattern)
        .nullable()
        .optional(),
});

/**
 * Body for linking an existing Discord server to an event.
 * @public
 */
export type DiscordLinkRequestDto = z.infer<typeof DiscordLinkRequestSchema>;
