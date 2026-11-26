import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

export const personTable = pgTable(
    'persons',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        name: text('name').notNull(),
        email: text('email').notNull(),
        discordId: text('discord_id'),
        organization: text('organization'),
        phone: text('phone'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        unique('persons_email_unique').on(table.email),
        unique('persons_discord_id_unique').on(table.discordId),
    ],
);
