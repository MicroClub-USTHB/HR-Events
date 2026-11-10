import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IWorkflow,
    IWorkflowInsert,
} from '@modules/workflow/interfaces/workflow.interface';

export interface IWorkflowRepository {
    findAllByEventId(eventId: string | null): Promise<IWorkflow[]>;
    findOneById(id: string): Promise<IWorkflow | null>;
    findOneByEventIdAndName(
        eventId: string | null,
        name: string,
    ): Promise<IWorkflow | null>;
    findOneDefaultByPersonTypeId(
        personTypeId: string,
    ): Promise<IWorkflow | null>;
    create(data: IWorkflowInsert): Promise<IWorkflow>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IWorkflowInsert,
    ): Promise<IWorkflow>;
    updateById(
        id: string,
        data: Partial<IWorkflowInsert>,
    ): Promise<IWorkflow | null>;
    deleteById(id: string): Promise<boolean>;
}
