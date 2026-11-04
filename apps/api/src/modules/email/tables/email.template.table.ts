import { sql } from 'drizzle-orm';
import {
    check,
    pgTable,
    text,
    timestamp,
    unique,
    uuid,
} from 'drizzle-orm/pg-core';

export const emailTemplateTable = pgTable(
    'email_templates',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id'),
        personTypeId: uuid('person_type_id'),
        kind: text('kind').notNull(),
        subject: text('subject').notNull(),
        body: text('body').notNull(),
        updatedBy: text('updated_by').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        // NULLS NOT DISTINCT: two defaults (event and type both null) of one kind also collide.
        unique('email_templates_scope_kind_unique')
            .on(table.eventId, table.personTypeId, table.kind)
            .nullsNotDistinct(),
        check(
            'email_templates_kind_check',
            sql`${table.kind} in ('accepted', 'waitlisted', 'rejected')`,
        ),
    ],
);
