import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { IDiscordLayoutDefinition } from '@modules/discord/interfaces/discord.layout-definition.interface';

export const discordLayoutTable = pgTable('discord_layout_templates', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique(),
    definition: jsonb('definition').$type<IDiscordLayoutDefinition>().notNull(),
    updatedBy: text('updated_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});
