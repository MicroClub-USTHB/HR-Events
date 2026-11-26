import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { stageTransitionTable } from '@modules/workflow/tables/workflow.transition.table';

export type IStageTransition = InferSelectModel<typeof stageTransitionTable>;
export type IStageTransitionInsert = InferInsertModel<
    typeof stageTransitionTable
>;
