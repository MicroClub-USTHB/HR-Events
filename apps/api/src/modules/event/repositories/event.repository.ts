import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, ilike, isNull } from 'drizzle-orm';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import { EnumEventMultiaiOutboxStatus } from '@modules/event/enums/event.multiai-outbox-status.enum';
import type {
    IEvent,
    IEventUpdateData,
} from '@modules/event/interfaces/event.interface';
import type {
    IEventListOptions,
    IEventRepository,
} from '@modules/event/interfaces/event.repository.interface';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';
import { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';
import { eventTable } from '@modules/event/tables/event.table';

@Injectable()
export class EventRepository implements IEventRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
        private readonly eventSearchUtil: EventSearchUtil,
    ) {}

    private async enqueueMultiaiOutbox(
        tx: IDatabaseTransactionClient,
        eventId: string,
    ): Promise<void> {
        await tx
            .insert(eventMultiaiOutboxTable)
            .values({ eventId })
            .onConflictDoUpdate({
                target: eventMultiaiOutboxTable.eventId,
                set: {
                    status: EnumEventMultiaiOutboxStatus.pending,
                    attempts: 0,
                    nextAttemptAt: new Date(),
                    lockedUntil: null,
                    lastError: null,
                    sentAt: null,
                    updatedAt: new Date(),
                },
            });
    }

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        { includeArchived, phaseId, search }: IEventListOptions,
    ): Promise<IResponsePaginationReturn<IEvent>> {
        const filters = [];
        if (!includeArchived) {
            filters.push(isNull(eventTable.archivedAt));
        }
        if (phaseId) {
            filters.push(eq(eventTable.phaseId, phaseId));
        }
        if (search) {
            const pattern = this.eventSearchUtil.containsPattern(search);
            filters.push(ilike(eventTable.name, pattern));
        }
        const where = filters.length ? and(...filters) : undefined;
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(eventTable)
                .where(where)
                .orderBy(desc(eventTable.startsAt), desc(eventTable.id))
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

    async create(
        dto: EventCreateRequestDto,
        createdBy: string | null,
    ): Promise<IEvent> {
        // The MultiAi outbox row is written with the event so a crash can never lose the sync.
        return this.databaseService.withTransaction(async tx => {
            const rows = await tx
                .insert(eventTable)
                .values({ ...dto, createdBy })
                .returning();
            const created = rows[0] as IEvent;
            await this.enqueueMultiaiOutbox(tx, created.id);

            return created;
        });
    }

    async updateById(
        id: string,
        data: IEventUpdateData,
    ): Promise<IEvent | null> {
        return this.databaseService.withTransaction(async tx => {
            const rows = await tx
                .update(eventTable)
                .set({ ...data, updatedAt: new Date() })
                .where(
                    and(eq(eventTable.id, id), isNull(eventTable.archivedAt)),
                )
                .returning();

            const updated = (rows[0] as IEvent) ?? null;
            if (!updated) {
                return null;
            }

            await this.enqueueMultiaiOutbox(tx, updated.id);
            return updated;
        });
    }

    async archiveById(id: string): Promise<IEvent | null> {
        const now = new Date();
        return this.databaseService.withTransaction(async tx => {
            const rows = await tx
                .update(eventTable)
                .set({ archivedAt: now, updatedAt: now })
                .where(
                    and(eq(eventTable.id, id), isNull(eventTable.archivedAt)),
                )
                .returning();

            const archived = (rows[0] as IEvent) ?? null;
            if (!archived) {
                return null;
            }

            await this.enqueueMultiaiOutbox(tx, archived.id);
            return archived;
        });
    }
}
