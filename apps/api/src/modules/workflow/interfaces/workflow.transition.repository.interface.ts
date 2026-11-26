import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IStageTransition,
    IStageTransitionInsert,
} from '@modules/workflow/interfaces/workflow.transition.interface';

export interface IStageTransitionRepository {
    findAllByEventPersonId(eventPersonId: string): Promise<IStageTransition[]>;
    create(data: IStageTransitionInsert): Promise<IStageTransition>;
    createInTx(
        tx: IDatabaseTransactionClient,
        data: IStageTransitionInsert,
    ): Promise<IStageTransition>;
}
