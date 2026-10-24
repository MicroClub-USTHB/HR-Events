import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { PersonCreateRequestDto } from '@modules/person/dtos/request/person.create.request.dto';
import type { IPerson } from '@modules/person/interfaces/person.interface';
import type { IPersonRepository } from '@modules/person/interfaces/person.repository.interface';
import { personTable } from '@modules/person/tables/person.table';

@Injectable()
export class PersonRepository implements IPersonRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<IPerson>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(personTable)
                .orderBy(desc(personTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(personTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IPerson | null> {
        const rows = await this.databaseService.client
            .select()
            .from(personTable)
            .where(eq(personTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: PersonCreateRequestDto): Promise<IPerson> {
        const rows = await this.databaseService.client
            .insert(personTable)
            .values(dto)
            .returning();

        return rows[0] as IPerson;
    }
}
