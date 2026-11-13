import {
    boolean,
    index,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';

export const submissionTable = pgTable(
    'submissions',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        formId: uuid('form_id').notNull(),
        mcidSubmissionId: text('mcid_submission_id').notNull().unique(),
        clientRef: text('client_ref').notNull().unique(),
        receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
        ingestedAt: timestamp('ingested_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        submitterEmail: text('submitter_email'),
        submitterDiscordId: text('submitter_discord_id'),
        eventPersonId: uuid('event_person_id'),
        isCurrent: boolean('is_current').notNull().default(true),
        unlinkedReason: text('unlinked_reason'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        index('submissions_form_id_idx').on(table.formId),
        index('submissions_form_id_is_current_idx').on(
            table.formId,
            table.isCurrent,
        ),
        index('submissions_event_person_id_idx').on(table.eventPersonId),
        index('submissions_submitter_email_idx').on(table.submitterEmail),
        index('submissions_submitter_discord_id_idx').on(
            table.submitterDiscordId,
        ),
        index('submissions_received_at_idx').on(table.receivedAt),
    ],
);
