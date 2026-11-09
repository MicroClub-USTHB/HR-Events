import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IStageTransition,
    IStageTransitionInsert,
} from '@modules/workflow/interfaces/workflow.transition.interface';
import type { IStageTransitionRepository } from '@modules/workflow/interfaces/workflow.transition.repository.interface';
import { stageTransitionTable } from '@modules/workflow/tables/workflow.transition.table';

@Injectable()
export class StageTransitionRepository implements IStageTransitionRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findAllByEventPersonId(
        eventPersonId: string,
    ): Promise<IStageTransition[]> {
        return this.databaseService.client
            .select()
            .from(stageTransitionTable)
            .where(eq(stageTransitionTable.eventPersonId, eventPersonId))
            .orderBy(asc(stageTransitionTable.createdAt));
    }

    async create(data: IStageTransitionInsert): Promise<IStageTransition> {
        const rows = await this.databaseService.client
            .insert(stageTransitionTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IStageTransitionInsert,
    ): Promise<IStageTransition> {
        const rows = await tx
            .insert(stageTransitionTable)
            .values(data)
            .returning();

        return rows[0];
    }
}
