import {
    customType,
    index,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';

/**
 * jsonb that keeps the value node-postgres already parsed. Drizzle's jsonb parses a string a second time,
 * so a text answer like "1128450529710854185" (a Discord ID) came back as a rounded number.
 */
const answerValue = customType<{ data: unknown; driverData: unknown }>({
    dataType: () => 'jsonb',
    toDriver: value => JSON.stringify(value),
    fromDriver: value => value,
});

export const answerTable = pgTable(
    'answers',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        submissionId: uuid('submission_id').notNull(),
        fieldKey: text('field_key').notNull(),
        value: answerValue('value').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [index('answers_submission_id_idx').on(table.submissionId)],
);
