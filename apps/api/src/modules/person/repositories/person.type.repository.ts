import { Injectable } from '@nestjs/common';
import { and, count, eq, isNull, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { IPersonType } from '@modules/person/interfaces/person.type.interface';
import type { IPersonTypeRepository } from '@modules/person/interfaces/person.type.repository.interface';
import { personTypeTable } from '@modules/person/tables/person.type.table';

@Injectable()
export class PersonTypeRepository implements IPersonTypeRepository {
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
        IResponsePaginationReturn<IPersonType>
    > {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(personTypeTable)
                .orderBy(personTypeTable.position, personTypeTable.name)
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(personTypeTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IPersonType | null> {
        const rows = await this.databaseService.client
            .select()
            .from(personTypeTable)
            .where(eq(personTypeTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(name: string): Promise<IPersonType> {
        const rows = await this.databaseService.client
            .insert(personTypeTable)
            .values({
                name,
                position: sql<number>`coalesce((select max(${personTypeTable.position}) from ${personTypeTable}), 0) + 1`,
            })
            .returning();

        return rows[0];
    }

    async updateNameById(
        id: string,
        name: string,
    ): Promise<IPersonType | null> {
        const rows = await this.databaseService.client
            .update(personTypeTable)
            .set({ name, updatedAt: new Date() })
            .where(
                and(
                    eq(personTypeTable.id, id),
                    eq(personTypeTable.isBuiltin, false),
                    isNull(personTypeTable.archivedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async archiveById(id: string): Promise<IPersonType | null> {
        const now = new Date();
        const rows = await this.databaseService.client
            .update(personTypeTable)
            .set({ archivedAt: now, updatedAt: now })
            .where(
                and(
                    eq(personTypeTable.id, id),
                    eq(personTypeTable.isBuiltin, false),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }
}
