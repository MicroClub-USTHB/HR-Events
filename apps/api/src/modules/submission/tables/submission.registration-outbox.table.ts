import {
    index,
    integer,
    jsonb,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import type { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';

export const submissionRegistrationOutboxTable = pgTable(
    'registration_outbox',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        formId: uuid('form_id').notNull(),
        payload: jsonb('payload').notNull().$type<Record<string, unknown>>(),
        idempotencyKey: text('idempotency_key').notNull(),
        status: text('status')
            .notNull()
            .default('pending')
            .$type<EnumRegistrationOutboxStatus>(),
        attempts: integer('attempts').notNull().default(0),
        nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        lockedUntil: timestamp('locked_until', { withTimezone: true }),
        lastError: text('last_error'),
        sentAt: timestamp('sent_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        uniqueIndex('registration_outbox_idempotency_key_unique').on(
            table.idempotencyKey,
        ),
        index('registration_outbox_form_id_idx').on(table.formId),
        index('registration_outbox_worker_idx').on(
            table.status,
            table.nextAttemptAt,
        ),
    ],
);
