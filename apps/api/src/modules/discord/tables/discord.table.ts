import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { IDiscordResources } from '@modules/discord/interfaces/discord.resources.interface';

export const discordTable = pgTable('event_discord', {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id').notNull().unique(),
    guildId: text('guild_id').notNull(),
    inviteUrl: text('invite_url'),
    categoryId: text('category_id'),
    scheduledEventId: text('scheduled_event_id'),
    resources: jsonb('resources')
        .$type<IDiscordResources>()
        .notNull()
        .default({ categories: [], roles: [] }),
    provisionedAt: timestamp('provisioned_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});
