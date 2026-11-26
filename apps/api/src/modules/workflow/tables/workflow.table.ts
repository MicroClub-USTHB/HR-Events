import { sql } from 'drizzle-orm';
import {
    boolean,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';

export const workflowTable = pgTable(
    'workflows',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id'),
        name: text('name').notNull(),
        personTypeId: uuid('person_type_id').notNull(),
        isDefault: boolean('is_default').notNull().default(false),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        uniqueIndex('workflows_event_id_name_unique')
            .on(table.eventId, table.name)
            .where(sql`event_id IS NOT NULL`),
        uniqueIndex('workflows_default_name_unique')
            .on(table.name)
            .where(sql`event_id IS NULL`),
        uniqueIndex('workflows_default_person_type_unique')
            .on(table.personTypeId)
            .where(sql`event_id IS NULL AND is_default = true`),
    ],
);
