import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const stageTransitionTable = pgTable(
    'stage_transitions',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventPersonId: uuid('event_person_id').notNull(),
        fromStageId: uuid('from_stage_id'),
        toStageId: uuid('to_stage_id').notNull(),
        actor: text('actor').notNull(),
        reason: text('reason'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        index('stage_transitions_event_person_id_idx').on(
            table.eventPersonId,
        ),
    ],
);
