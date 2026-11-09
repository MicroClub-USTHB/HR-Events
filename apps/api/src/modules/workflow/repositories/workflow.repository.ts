import { Injectable } from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IWorkflow,
    IWorkflowInsert,
} from '@modules/workflow/interfaces/workflow.interface';
import type { IWorkflowRepository } from '@modules/workflow/interfaces/workflow.repository.interface';
import { workflowTable } from '@modules/workflow/tables/workflow.table';

@Injectable()
export class WorkflowRepository implements IWorkflowRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findAllByEventId(eventId: string | null): Promise<IWorkflow[]> {
        const client = this.databaseService.client;
        const condition = eventId
            ? eq(workflowTable.eventId, eventId)
            : isNull(workflowTable.eventId);

        return client
            .select()
            .from(workflowTable)
            .where(condition)
            .orderBy(asc(workflowTable.name));
    }

    async findOneById(id: string): Promise<IWorkflow | null> {
        const rows = await this.databaseService.client
            .select()
            .from(workflowTable)
            .where(eq(workflowTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByEventIdAndName(
        eventId: string | null,
        name: string,
    ): Promise<IWorkflow | null> {
        const condition = eventId
            ? and(
                  eq(workflowTable.eventId, eventId),
                  eq(workflowTable.name, name),
              )
            : and(isNull(workflowTable.eventId), eq(workflowTable.name, name));

        const rows = await this.databaseService.client
            .select()
            .from(workflowTable)
            .where(condition)
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneDefaultByPersonTypeId(
        personTypeId: string,
    ): Promise<IWorkflow | null> {
        const rows = await this.databaseService.client
            .select()
            .from(workflowTable)
            .where(
                and(
                    isNull(workflowTable.eventId),
                    eq(workflowTable.personTypeId, personTypeId),
                    eq(workflowTable.isDefault, true),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: IWorkflowInsert): Promise<IWorkflow> {
        const rows = await this.databaseService.client
            .insert(workflowTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IWorkflowInsert,
    ): Promise<IWorkflow> {
        const rows = await tx.insert(workflowTable).values(data).returning();

        return rows[0];
    }

    async updateById(
        id: string,
        data: Partial<IWorkflowInsert>,
    ): Promise<IWorkflow | null> {
        const rows = await this.databaseService.client
            .update(workflowTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(workflowTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async deleteById(id: string): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(workflowTable)
            .where(eq(workflowTable.id, id))
            .returning();

        return rows.length > 0;
    }
}
