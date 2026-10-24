import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { WorkflowCreateRequestDto } from '@modules/workflow/dtos/request/workflow.create.request.dto';
import type { IWorkflow } from '@modules/workflow/interfaces/workflow.interface';
import type { IWorkflowRepository } from '@modules/workflow/interfaces/workflow.repository.interface';
import { workflowTable } from '@modules/workflow/tables/workflow.table';

@Injectable()
export class WorkflowRepository implements IWorkflowRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<IWorkflow>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(workflowTable)
                .orderBy(desc(workflowTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(workflowTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IWorkflow | null> {
        const rows = await this.databaseService.client
            .select()
            .from(workflowTable)
            .where(eq(workflowTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: WorkflowCreateRequestDto): Promise<IWorkflow> {
        const rows = await this.databaseService.client
            .insert(workflowTable)
            .values(dto)
            .returning();

        return rows[0] as IWorkflow;
    }
}
