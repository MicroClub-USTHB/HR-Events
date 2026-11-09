import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { workflowStageTable } from '@modules/workflow/tables/workflow.stage.table';

export type IWorkflowStage = InferSelectModel<typeof workflowStageTable>;
export type IWorkflowStageInsert = InferInsertModel<typeof workflowStageTable>;
