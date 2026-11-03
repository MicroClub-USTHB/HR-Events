import { z } from 'zod';

const ResourceSchema = z.object({ name: z.string(), id: z.string() });

const CategorySchema = ResourceSchema.extend({
    channels: z.array(
        ResourceSchema.extend({ type: z.enum(['text', 'voice']) }),
    ),
});

/**
 * Shapes the Discord state of an event on the wire (ISO-8601 dates).
 * @public
 */
export const DiscordSchema = z.object({
    eventId: z.uuid(),
    guildId: z.string(),
    inviteUrl: z.string().nullable(),
    categoryId: z.string().nullable(),
    scheduledEventId: z.string().nullable(),
    provisionedAt: z.iso.datetime().nullable(),
    categories: z.array(CategorySchema),
    roles: z.array(ResourceSchema),
});

/**
 * Discord state of an event as it appears on the wire.
 * @public
 */
export type DiscordDto = z.infer<typeof DiscordSchema>;
