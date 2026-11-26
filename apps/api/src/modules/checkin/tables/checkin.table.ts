import { sql } from 'drizzle-orm';
import {
    pgTable,
    text,
    timestamp,
    unique,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';

// event_person_id and event_id are plain uuid references across modules:
// no foreign keys (owner domains validate).
export const qrTokenTable = pgTable(
    'qr_tokens',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventPersonId: uuid('event_person_id').notNull(),
        eventId: uuid('event_id').notNull(),
        token: text('token').notNull(),
        issuedAt: timestamp('issued_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
        checkedInBy: text('checked_in_by'),
        revokedAt: timestamp('revoked_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        unique('qr_tokens_token_unique').on(table.token),
        // Exactly one active token per event person; reissued tokens stay in
        // the table (revoked) so a scan of the old code is refused distinctly.
        uniqueIndex('qr_tokens_event_person_active_unique')
            .on(table.eventPersonId)
            .where(sql`revoked_at is null`),
    ],
);
