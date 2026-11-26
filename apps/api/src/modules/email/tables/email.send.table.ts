import { sql } from 'drizzle-orm';
import {
    check,
    index,
    integer,
    pgTable,
    text,
    timestamp,
    unique,
    uuid,
} from 'drizzle-orm/pg-core';
import type { EmailSendStatus } from '@hr-event/contracts';

// event_id, event_person_id and template_id are plain uuid references across
// modules: no foreign keys (owner domains validate).
export const emailSendTable = pgTable(
    'email_sends',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        eventPersonId: uuid('event_person_id').notNull(),
        kind: text('kind').notNull(),
        templateId: uuid('template_id').notNull(),
        recipientEmail: text('recipient_email').notNull(),
        recipientName: text('recipient_name').notNull(),
        idempotencyKey: text('idempotency_key').notNull(),
        status: text('status')
            .notNull()
            .default('pending')
            .$type<EmailSendStatus>(),
        attempts: integer('attempts').notNull().default(0),
        nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        lockedUntil: timestamp('locked_until', { withTimezone: true }),
        lastError: text('last_error'),
        sentAt: timestamp('sent_at', { withTimezone: true }),
        createdBy: text('created_by').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        // One row per event person and kind: nothing is queued twice.
        unique('email_sends_idempotency_key_unique').on(table.idempotencyKey),
        index('email_sends_claim_idx').on(
            table.status,
            table.nextAttemptAt,
            table.createdAt,
        ),
        check(
            'email_sends_kind_check',
            sql`${table.kind} in ('accepted', 'waitlisted', 'rejected')`,
        ),
        check(
            'email_sends_status_check',
            sql`${table.status} in ('pending', 'sending', 'sent', 'failed')`,
        ),
    ],
);
