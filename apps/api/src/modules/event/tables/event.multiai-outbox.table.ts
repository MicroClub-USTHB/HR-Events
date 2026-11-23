import {
    index,
    integer,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import type { EnumEventMultiaiOutboxStatus } from '@modules/event/enums/event.multiai-outbox-status.enum';
import { eventTable } from '@modules/event/tables/event.table';

export const eventMultiaiOutboxTable = pgTable(
    'multiai_event_outbox',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id')
            .notNull()
            .unique()
            .references(() => eventTable.id),
        status: text('status')
            .notNull()
            .default('pending')
            .$type<EnumEventMultiaiOutboxStatus>(),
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
        index('multiai_event_outbox_worker_idx').on(
            table.status,
            table.nextAttemptAt,
        ),
    ],
);
