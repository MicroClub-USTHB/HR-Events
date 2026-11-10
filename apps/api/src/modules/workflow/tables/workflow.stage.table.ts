import {
    integer,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import type { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';

export const workflowStageTable = pgTable(
    'workflow_stages',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        workflowId: uuid('workflow_id').notNull(),
        name: text('name').notNull(),
        kind: text('kind').notNull().$type<EnumWorkflowStageKind>(),
        position: integer('position').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        uniqueIndex('workflow_stages_workflow_id_position_unique').on(
            table.workflowId,
            table.position,
        ),
    ],
);
