import { Injectable } from '@nestjs/common';
import { count, desc, eq, isNull } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import type { IEvent } from '@modules/event/interfaces/event.interface';
import type { IEventRepository } from '@modules/event/interfaces/event.repository.interface';
import { eventTable } from '@modules/event/tables/event.table';

@Injectable()
export class EventRepository implements IEventRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        includeArchived: boolean,
    ): Promise<IResponsePaginationReturn<IEvent>> {
        const where = includeArchived
            ? undefined
            : isNull(eventTable.archivedAt);
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(eventTable)
                .where(where)
                .orderBy(desc(eventTable.startsAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(eventTable).where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IEvent | null> {
        const rows = await this.databaseService.client
            .select()
            .from(eventTable)
            .where(eq(eventTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: EventCreateRequestDto): Promise<IEvent> {
        const rows = await this.databaseService.client
            .insert(eventTable)
            .values(dto)
            .returning();

        return rows[0] as IEvent;
    }
}
