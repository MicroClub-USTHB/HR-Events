import { Injectable } from '@nestjs/common';
import { asc, eq, inArray } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IWorkflowStage,
    IWorkflowStageInsert,
} from '@modules/workflow/interfaces/workflow.stage.interface';
import type { IWorkflowStageRepository } from '@modules/workflow/interfaces/workflow.stage.repository.interface';
import { workflowStageTable } from '@modules/workflow/tables/workflow.stage.table';

@Injectable()
export class WorkflowStageRepository implements IWorkflowStageRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findAllByWorkflowId(workflowId: string): Promise<IWorkflowStage[]> {
        return this.databaseService.client
            .select()
            .from(workflowStageTable)
            .where(eq(workflowStageTable.workflowId, workflowId))
            .orderBy(asc(workflowStageTable.position));
    }

    async findAllByWorkflowIds(
        workflowIds: string[],
    ): Promise<IWorkflowStage[]> {
        if (workflowIds.length === 0) {
            return [];
        }

        return this.databaseService.client
            .select()
            .from(workflowStageTable)
            .where(inArray(workflowStageTable.workflowId, workflowIds))
            .orderBy(asc(workflowStageTable.position));
    }

    async findOneById(id: string): Promise<IWorkflowStage | null> {
        const rows = await this.databaseService.client
            .select()
            .from(workflowStageTable)
            .where(eq(workflowStageTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: IWorkflowStageInsert): Promise<IWorkflowStage> {
        const rows = await this.databaseService.client
            .insert(workflowStageTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createManyInTx(
        tx: IDatabaseTransactionClient,
        data: IWorkflowStageInsert[],
    ): Promise<IWorkflowStage[]> {
        if (data.length === 0) {
            return [];
        }

        return tx.insert(workflowStageTable).values(data).returning();
    }

    async updateById(
        id: string,
        data: Partial<IWorkflowStageInsert>,
    ): Promise<IWorkflowStage | null> {
        const rows = await this.databaseService.client
            .update(workflowStageTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(workflowStageTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async reorderInTx(
        tx: IDatabaseTransactionClient,
        updates: { id: string; position: number }[],
    ): Promise<void> {
        // The (workflow_id, position) unique index is checked per row, so park
        // every stage on a negative position before writing the final ones.
        for (const item of updates) {
            await tx
                .update(workflowStageTable)
                .set({ position: -item.position })
                .where(eq(workflowStageTable.id, item.id));
        }
        for (const item of updates) {
            await tx
                .update(workflowStageTable)
                .set({ position: item.position, updatedAt: new Date() })
                .where(eq(workflowStageTable.id, item.id));
        }
    }

    async deleteById(id: string): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(workflowStageTable)
            .where(eq(workflowStageTable.id, id))
            .returning();

        return rows.length > 0;
    }
}
