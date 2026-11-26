import { sql } from 'drizzle-orm';
import {
    index,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import type { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import type { EnumFormStatus } from '@modules/form/enums/form.status.enum';

export const formTable = pgTable(
    'forms',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        eventId: uuid('event_id').notNull(),
        workflowId: uuid('workflow_id'),
        purpose: text('purpose').notNull().$type<EnumFormPurpose>(),
        name: text('name').notNull(),
        description: text('description'),
        slug: text('slug').notNull(),
        status: text('status')
            .notNull()
            .$type<EnumFormStatus>()
            .default(sql`'draft'`),
        webhookId: text('webhook_id'),
        webhookSecretEnc: text('webhook_secret_enc'),
        webhookGoneAt: timestamp('webhook_gone_at', { withTimezone: true }),
        archivedAt: timestamp('archived_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        uniqueIndex('forms_slug_unique').on(table.slug),
        index('forms_event_id_idx').on(table.eventId),
        index('forms_workflow_id_idx').on(table.workflowId),
    ],
);
