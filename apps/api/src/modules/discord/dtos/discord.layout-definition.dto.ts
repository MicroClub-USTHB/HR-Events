import { z } from 'zod';
import {
    DiscordLayoutCategoriesMaxLength,
    DiscordLayoutChannelsMaxLength,
    DiscordLayoutRolesMaxLength,
    DiscordLayoutTotalChannelsMaxLength,
    DiscordNameMaxLength,
} from '@modules/discord/constants/discord.constant';

const NameSchema = z.string().trim().min(1).max(DiscordNameMaxLength);

const hasUniqueNames = (items: { name: string }[]): boolean =>
    new Set(items.map(item => item.name.toLowerCase())).size === items.length;

const CategorySchema = z.object({
    name: NameSchema,
    channels: z
        .array(z.object({ name: NameSchema, type: z.enum(['text', 'voice']) }))
        .min(1)
        .max(DiscordLayoutChannelsMaxLength)
        .refine(hasUniqueNames, 'Channel names must be unique in a category'),
});

/**
 * Validates what a layout template provisions: categories with their channels, and roles.
 * @public
 */
export const DiscordLayoutDefinitionSchema = z.object({
    categories: z
        .array(CategorySchema)
        .min(1)
        .max(DiscordLayoutCategoriesMaxLength)
        .refine(hasUniqueNames, 'Category names must be unique')
        .refine(
            categories =>
                categories.reduce(
                    (total, category) => total + category.channels.length,
                    0,
                ) <= DiscordLayoutTotalChannelsMaxLength,
            `At most ${DiscordLayoutTotalChannelsMaxLength} channels in total`,
        ),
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
