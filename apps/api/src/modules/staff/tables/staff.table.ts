import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

// event_id is a plain uuid and discord_id a member reference: no foreign keys (MCID boundary).
export const staffTable = pgTable(
    'event_staff',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        discordId: text('discord_id').notNull(),
        department: text('department').notNull(),
        archivedAt: timestamp('archived_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        unique('event_staff_event_id_discord_id_unique').on(
            table.eventId,
            table.discordId,
        ),
    ],
);
