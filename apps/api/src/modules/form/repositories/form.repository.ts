import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IForm,
    IFormInsert,
} from '@modules/form/interfaces/form.interface';
import type {
    IFormListFilter,
    IFormRepository,
} from '@modules/form/interfaces/form.repository.interface';
import { formTable } from '@modules/form/tables/form.table';

@Injectable()
export class FormRepository implements IFormRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        filter: IFormListFilter,
    ): Promise<IResponsePaginationReturn<IForm>> {
        const client = this.databaseService.client;
        const conditions = [eq(formTable.eventId, filter.eventId)];

        if (filter.purpose) {
            conditions.push(eq(formTable.purpose, filter.purpose));
        }
        if (filter.status) {
            conditions.push(eq(formTable.status, filter.status));
        }

        const whereClause = and(...conditions);

        const [data, totals] = await Promise.all([
            client
                .select()
                .from(formTable)
                .where(whereClause)
                .orderBy(desc(formTable.createdAt))
                .limit(limit)
                .offset(offset),
            client
                .select({ total: count() })
                .from(formTable)
                .where(whereClause),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findFormsWithLinkedWebhooks(): Promise<IForm[]> {
        return this.databaseService.client
            .select()
            .from(formTable)
            .where(
                and(
                    isNotNull(formTable.webhookId),
                    // A gone webhook answers 410: skip it until HR relinks or syncs.
                    isNull(formTable.webhookGoneAt),
                    isNull(formTable.archivedAt),
                ),
            );
    }

    async findOneById(id: string): Promise<IForm | null> {
        const rows = await this.databaseService.client
            .select()
            .from(formTable)
            .where(eq(formTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneBySlug(slug: string): Promise<IForm | null> {
        const rows = await this.databaseService.client
            .select()
            .from(formTable)
            .where(eq(formTable.slug, slug))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: IFormInsert): Promise<IForm> {
        const rows = await this.databaseService.client
            .insert(formTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IFormInsert,
    ): Promise<IForm> {
        const rows = await tx.insert(formTable).values(data).returning();
        return rows[0];
    }

    async updateById(
        id: string,
        data: Partial<IFormInsert>,
    ): Promise<IForm | null> {
        const rows = await this.databaseService.client
            .update(formTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(formTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: Partial<IFormInsert>,
    ): Promise<IForm | null> {
        const rows = await tx
            .update(formTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(formTable.id, id))
            .returning();

        return rows[0] ?? null;
    }
}
