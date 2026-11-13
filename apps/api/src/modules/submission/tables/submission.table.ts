import { boolean, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const submissionTable = pgTable('submissions', {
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
});
