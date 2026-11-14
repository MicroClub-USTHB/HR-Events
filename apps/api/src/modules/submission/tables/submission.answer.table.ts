import {
    index,
    jsonb,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';

export const answerTable = pgTable(
    'answers',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        submissionId: uuid('submission_id').notNull(),
        fieldKey: text('field_key').notNull(),
        value: jsonb('value').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [index('answers_submission_id_idx').on(table.submissionId)],
);
