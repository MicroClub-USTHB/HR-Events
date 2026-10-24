import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { ReviewCreateRequestDto } from '@modules/review/dtos/request/review.create.request.dto';
import type { IReview } from '@modules/review/interfaces/review.interface';
import type { IReviewRepository } from '@modules/review/interfaces/review.repository.interface';
import { reviewTable } from '@modules/review/tables/review.table';

@Injectable()
export class ReviewRepository implements IReviewRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<IReview>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(reviewTable)
                .orderBy(desc(reviewTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(reviewTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IReview | null> {
        const rows = await this.databaseService.client
            .select()
            .from(reviewTable)
            .where(eq(reviewTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: ReviewCreateRequestDto): Promise<IReview> {
        const rows = await this.databaseService.client
            .insert(reviewTable)
            .values(dto)
            .returning();

        return rows[0] as IReview;
    }
}
