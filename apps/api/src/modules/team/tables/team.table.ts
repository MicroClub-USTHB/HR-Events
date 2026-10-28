import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import type { EnumTeamKind } from '@modules/team/enums/team.kind.enum';

export const teamTable = pgTable(
    'teams',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        name: text('name').notNull(),
        description: text('description').notNull().default(''),
        kind: text('kind').$type<EnumTeamKind>().notNull(),
        archivedAt: timestamp('archived_at', { withTimezone: true }),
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
