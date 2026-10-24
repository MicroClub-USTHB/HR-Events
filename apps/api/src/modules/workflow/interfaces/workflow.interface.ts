import type { InferSelectModel } from 'drizzle-orm';
import type { workflowTable } from '@modules/workflow/tables/workflow.table';

export type IWorkflow = InferSelectModel<typeof workflowTable>;
