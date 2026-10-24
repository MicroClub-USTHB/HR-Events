import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EmailCreateRequestDto } from '@modules/email/dtos/request/email.create.request.dto';
import type { IEmail } from '@modules/email/interfaces/email.interface';
import type { IEmailRepository } from '@modules/email/interfaces/email.repository.interface';
import { emailTable } from '@modules/email/tables/email.table';

@Injectable()
export class EmailRepository implements IEmailRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<IEmail>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(emailTable)
                .orderBy(desc(emailTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(emailTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IEmail | null> {
        const rows = await this.databaseService.client
            .select()
            .from(emailTable)
            .where(eq(emailTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: EmailCreateRequestDto): Promise<IEmail> {
        const rows = await this.databaseService.client
            .insert(emailTable)
            .values(dto)
            .returning();

        return rows[0] as IEmail;
    }
}
