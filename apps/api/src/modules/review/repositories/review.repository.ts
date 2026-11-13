import { Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IReviewDecision,
    IReviewDecisionInsertData,
} from '@modules/review/interfaces/review.interface';
import type {
    IReviewRepository,
    IReviewListOptions,
} from '@modules/review/interfaces/review.repository.interface';
import { reviewDecisionTable } from '@modules/review/tables/review.decision.table';

@Injectable()
export class ReviewRepository implements IReviewRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        { eventId, eventPersonId }: IReviewListOptions,
    ): Promise<IResponsePaginationReturn<IReviewDecision>> {
        const conditions = [];
        if (eventId) {
            conditions.push(eq(reviewDecisionTable.eventId, eventId));
        }
        if (eventPersonId) {
            conditions.push(
                eq(reviewDecisionTable.eventPersonId, eventPersonId),
            );
        }
        const where = conditions.length > 0 ? and(...conditions) : undefined;

        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(reviewDecisionTable)
                .where(where)
                .orderBy(
                    asc(reviewDecisionTable.decidedAt),
                    asc(reviewDecisionTable.id),
                )
                .limit(limit)
                .offset(offset),
            client
                .select({ total: count() })
                .from(reviewDecisionTable)
                .where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IReviewDecisionInsertData,
    ): Promise<IReviewDecision> {
        const rows = await tx
            .insert(reviewDecisionTable)
            .values(data)
            .returning();

        return rows[0] as IReviewDecision;
    }
}
