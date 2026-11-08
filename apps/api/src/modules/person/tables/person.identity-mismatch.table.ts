import { sql } from 'drizzle-orm';
import {
    boolean,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';

// kept_person_id and other_person_id reference persons through custom-SQL foreign keys (table files
// cannot import another table's symbol). event_id is a plain uuid reference to another module.
export const personIdentityMismatchTable = pgTable(
    'person_identity_mismatches',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        keptPersonId: uuid('kept_person_id').notNull(),
        otherPersonId: uuid('other_person_id').notNull(),
        eventId: uuid('event_id'),
        source: text('source'),
        firstSeenAt: timestamp('first_seen_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        resolvedAt: timestamp('resolved_at', { withTimezone: true }),
        resolvedBy: text('resolved_by'),
        // HR decided the two really are different people: the pair is never recorded again.
        dismissed: boolean('dismissed').notNull().default(false),
    },
    table => [
        uniqueIndex('person_identity_mismatches_unresolved_pair_unique')
            .on(table.keptPersonId, table.otherPersonId)
            .where(sql`${table.resolvedAt} is null`),
    ],
);
