import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IWorkflowStage,
    IWorkflowStageInsert,
} from '@modules/workflow/interfaces/workflow.stage.interface';

export interface IWorkflowStageRepository {
    findAllByWorkflowId(workflowId: string): Promise<IWorkflowStage[]>;
    findAllByWorkflowIds(workflowIds: string[]): Promise<IWorkflowStage[]>;
    findOneById(id: string): Promise<IWorkflowStage | null>;
    create(data: IWorkflowStageInsert): Promise<IWorkflowStage>;
    createManyInTx(
        tx: IDatabaseTransactionClient,
        data: IWorkflowStageInsert[],
    ): Promise<IWorkflowStage[]>;
    updateById(
        id: string,
        data: Partial<IWorkflowStageInsert>,
    ): Promise<IWorkflowStage | null>;
    reorderInTx(
        tx: IDatabaseTransactionClient,
        updates: { id: string; position: number }[],
    ): Promise<void>;
    deleteById(id: string): Promise<boolean>;
}
