import { sql } from 'drizzle-orm';
import {
    check,
    index,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';

export const reviewDecisionTable = pgTable(
    'review_decisions',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        eventPersonId: uuid('event_person_id').notNull(),
        submissionId: uuid('submission_id'),
        outcome: text('outcome').notNull(),
        reason: text('reason'),
        source: text('source').notNull(),
        decidedBy: text('decided_by').notNull(),
        decidedAt: timestamp('decided_at', { withTimezone: true }).notNull(),
    },
    table => [
        index('review_decisions_event_id_idx').on(table.eventId),
        index('review_decisions_event_person_id_idx').on(table.eventPersonId),
        check(
            'review_decisions_outcome_check',
            sql`${table.outcome} in ('accepted', 'waitlisted', 'rejected')`,
        ),
        check(
            'review_decisions_source_check',
            sql`${table.source} in ('review', 'direct_add')`,
        ),
    ],
);
