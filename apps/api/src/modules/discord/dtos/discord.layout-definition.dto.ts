import { z } from 'zod';
import {
    DiscordLayoutChannelsMaxLength,
    DiscordLayoutRolesMaxLength,
    DiscordNameMaxLength,
} from '@modules/discord/constants/discord.constant';

const NameSchema = z.string().trim().min(1).max(DiscordNameMaxLength);

const hasUniqueNames = (items: { name: string }[]): boolean =>
    new Set(items.map(item => item.name.toLowerCase())).size === items.length;

/**
 * Validates what a layout template provisions: one category, its channels and roles.
 * @public
 */
export const DiscordLayoutDefinitionSchema = z.object({
    categoryName: NameSchema,
    channels: z
        .array(z.object({ name: NameSchema, type: z.enum(['text', 'voice']) }))
        .min(1)
        .max(DiscordLayoutChannelsMaxLength)
        .refine(hasUniqueNames, 'Channel names must be unique'),
    roles: z
        .array(
            z.object({
                name: NameSchema,
                color: z.number().int().min(0).max(0xffffff).optional(),
            }),
        )
        .max(DiscordLayoutRolesMaxLength)
        .refine(hasUniqueNames, 'Role names must be unique'),
});

/**
 * What a layout template provisions.
 * @public
 */
export type DiscordLayoutDefinitionDto = z.infer<
    typeof DiscordLayoutDefinitionSchema
>;
