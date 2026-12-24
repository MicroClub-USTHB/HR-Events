import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

export const teamTable = pgTable(
    'teams',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        name: text('name').notNull(),
        description: text('description').notNull().default(''),
        archivedAt: timestamp('archived_at', { withTimezone: true }),
        // When HR approved the team. A team named on the public form waits (null) and stays off the form's
        // team list until then, so anyone can type a name but only HR decides what every registrant sees (#153).
        approvedAt: timestamp('approved_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        unique('teams_event_id_name_unique').on(table.eventId, table.name),
    ],
);
