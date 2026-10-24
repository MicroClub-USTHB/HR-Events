import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { SubmissionCreateRequestDto } from '@modules/submission/dtos/request/submission.create.request.dto';
import type { ISubmission } from '@modules/submission/interfaces/submission.interface';
import type { ISubmissionRepository } from '@modules/submission/interfaces/submission.repository.interface';
import { submissionTable } from '@modules/submission/tables/submission.table';

@Injectable()
export class SubmissionRepository implements ISubmissionRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<
        IResponsePaginationReturn<ISubmission>
    > {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(submissionTable)
                .orderBy(desc(submissionTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(submissionTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<ISubmission | null> {
        const rows = await this.databaseService.client
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: SubmissionCreateRequestDto): Promise<ISubmission> {
        const rows = await this.databaseService.client
            .insert(submissionTable)
            .values(dto)
            .returning();

        return rows[0] as ISubmission;
    }
}
