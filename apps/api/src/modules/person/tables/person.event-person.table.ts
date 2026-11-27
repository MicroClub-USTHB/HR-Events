import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

// event_id, workflow_id, stage_id, team_id and source_submission_id are plain
// uuid references across modules: no foreign keys (owner domains validate).
export const eventPersonTable = pgTable(
    'event_persons',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        personId: uuid('person_id').notNull(),
        typeId: uuid('type_id').notNull(),
        workflowId: uuid('workflow_id').notNull(),
        stageId: uuid('stage_id').notNull(),
        teamId: uuid('team_id'),
        // What the person typed when they joined their team under another spelling ("Alpah" for "Alpha"); null otherwise.
        teamTypedName: text('team_typed_name'),
        sourceSubmissionId: uuid('source_submission_id'),
        addedBy: text('added_by'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        unique('event_persons_event_id_person_id_unique').on(
            table.eventId,
            table.personId,
        ),
    ],
);
