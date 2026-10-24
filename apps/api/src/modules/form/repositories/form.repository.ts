import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { FormCreateRequestDto } from '@modules/form/dtos/request/form.create.request.dto';
import type { IForm } from '@modules/form/interfaces/form.interface';
import type { IFormRepository } from '@modules/form/interfaces/form.repository.interface';
import { formTable } from '@modules/form/tables/form.table';

@Injectable()
export class FormRepository implements IFormRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<IForm>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(formTable)
                .orderBy(desc(formTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(formTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IForm | null> {
        const rows = await this.databaseService.client
            .select()
            .from(formTable)
            .where(eq(formTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: FormCreateRequestDto): Promise<IForm> {
        const rows = await this.databaseService.client
            .insert(formTable)
            .values(dto)
            .returning();

        return rows[0] as IForm;
    }
}
