import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { workflowTable } from '@modules/workflow/tables/workflow.table';
import type { IWorkflowStage } from '@modules/workflow/interfaces/workflow.stage.interface';

export type IWorkflow = InferSelectModel<typeof workflowTable>;
export type IWorkflowInsert = InferInsertModel<typeof workflowTable>;

export interface IWorkflowWithStages extends IWorkflow {
    stages: IWorkflowStage[];
}
