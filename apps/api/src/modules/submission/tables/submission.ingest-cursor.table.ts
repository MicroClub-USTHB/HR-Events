import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const ingestCursorTable = pgTable('ingest_cursors', {
    id: uuid('id').primaryKey().defaultRandom(),
    formId: uuid('form_id').notNull().unique(),
    cursor: text('cursor').notNull(),
    lastPulledAt: timestamp('last_pulled_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});
