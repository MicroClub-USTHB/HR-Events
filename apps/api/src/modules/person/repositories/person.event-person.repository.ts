import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IEventPeopleSummary,
    IEventPerson,
    IEventPersonDetail,
    IEventPersonInsertData,
    IEventPersonListOptions,
    IEventPersonUpdateData,
} from '@modules/person/interfaces/person.event-person.interface';
import type { IEventPersonRepository } from '@modules/person/interfaces/person.event-person.repository.interface';
import { PersonSearchUtil } from '@modules/person/utils/person.search.util';
import { eventPersonTable } from '@modules/person/tables/person.event-person.table';
import { personIdentityMismatchTable } from '@modules/person/tables/person.identity-mismatch.table';
import { personTable } from '@modules/person/tables/person.table';

@Injectable()
export class EventPersonRepository implements IEventPersonRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
        private readonly personSearchUtil: PersonSearchUtil,
    ) {}

    private detailColumns() {
        return {
            id: eventPersonTable.id,
            eventId: eventPersonTable.eventId,
            personId: eventPersonTable.personId,
            typeId: eventPersonTable.typeId,
            workflowId: eventPersonTable.workflowId,
            stageId: eventPersonTable.stageId,
            teamId: eventPersonTable.teamId,
            teamTypedName: eventPersonTable.teamTypedName,
            sourceSubmissionId: eventPersonTable.sourceSubmissionId,
            addedBy: eventPersonTable.addedBy,
            createdAt: eventPersonTable.createdAt,
            updatedAt: eventPersonTable.updatedAt,
            name: personTable.name,
            email: personTable.email,
            discordId: personTable.discordId,
            organization: personTable.organization,
            phone: personTable.phone,
            hasUnresolvedMismatch: sql<boolean>`exists (select 1 from ${personIdentityMismatchTable} where ${personIdentityMismatchTable.resolvedAt} is null and (${personIdentityMismatchTable.keptPersonId} = ${eventPersonTable.personId} or ${personIdentityMismatchTable.otherPersonId} = ${eventPersonTable.personId}))`,
        };
    }

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        {
            eventId,
            workflowId,
            stageId,
            teamId,
            personTypeId,
            search,
        }: IEventPersonListOptions,
    ): Promise<IResponsePaginationReturn<IEventPersonDetail>> {
        const filters = [eq(eventPersonTable.eventId, eventId)];
        if (workflowId) {
            filters.push(eq(eventPersonTable.workflowId, workflowId));
        }
        if (stageId) {
            filters.push(eq(eventPersonTable.stageId, stageId));
        }
        if (teamId) {
            filters.push(eq(eventPersonTable.teamId, teamId));
        }
        if (personTypeId) {
            filters.push(eq(eventPersonTable.typeId, personTypeId));
        }
        if (search) {
            const pattern = this.personSearchUtil.containsPattern(search);
            const searchFilter = or(
                ilike(personTable.name, pattern),
                ilike(personTable.email, pattern),
            );
            if (searchFilter) {
                filters.push(searchFilter);
            }
        }
        const where = and(...filters);
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select(this.detailColumns())
                .from(eventPersonTable)
                .innerJoin(
                    personTable,
                    eq(eventPersonTable.personId, personTable.id),
                )
                .where(where)
                .orderBy(
                    asc(eventPersonTable.createdAt),
                    asc(eventPersonTable.id),
                )
                .limit(limit)
                .offset(offset),
            client
                .select({ total: count() })
                .from(eventPersonTable)
                .innerJoin(
                    personTable,
                    eq(eventPersonTable.personId, personTable.id),
                )
                .where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IEventPerson | null> {
        const rows = await this.databaseService.client
            .select()
            .from(eventPersonTable)
            .where(eq(eventPersonTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    // Locks the row until the caller's transaction ends, so a concurrent stage
    // move (review, check-in) waits instead of acting on a stale stage.
    async findOneByIdForUpdateInTx(
        tx: IDatabaseTransactionClient,
        id: string,
    ): Promise<IEventPerson | null> {
        const rows = await tx
            .select()
            .from(eventPersonTable)
            .where(eq(eventPersonTable.id, id))
            .limit(1)
            .for('update');

        return rows[0] ?? null;
    }

    async findOneByEventIdAndPersonId(
        eventId: string,
        personId: string,
    ): Promise<IEventPerson | null> {
        const rows = await this.databaseService.client
            .select()
            .from(eventPersonTable)
            .where(
                and(
                    eq(eventPersonTable.eventId, eventId),
                    eq(eventPersonTable.personId, personId),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneDetailById(id: string): Promise<IEventPersonDetail | null> {
        const rows = await this.databaseService.client
            .select(this.detailColumns())
            .from(eventPersonTable)
            .innerJoin(
                personTable,
                eq(eventPersonTable.personId, personTable.id),
            )
            .where(eq(eventPersonTable.id, id))
            .limit(1);

        return (rows[0] as IEventPersonDetail | undefined) ?? null;
    }

    /** The event persons of one event sitting at one of these stages. */
    async findAllByEventIdAndStageIds(
        eventId: string,
        stageIds: string[],
    ): Promise<IEventPersonDetail[]> {
        if (stageIds.length === 0) {
            return [];
        }

        const rows = await this.databaseService.client
            .select(this.detailColumns())
            .from(eventPersonTable)
            .innerJoin(
                personTable,
                eq(eventPersonTable.personId, personTable.id),
            )
            .where(
                and(
                    eq(eventPersonTable.eventId, eventId),
                    inArray(eventPersonTable.stageId, stageIds),
                ),
            )
            .orderBy(asc(eventPersonTable.createdAt), asc(eventPersonTable.id));

        return rows as IEventPersonDetail[];
    }

    async create(data: IEventPersonInsertData): Promise<IEventPerson> {
        const rows = await this.databaseService.client
            .insert(eventPersonTable)
            .values(data)
            .returning();

        return rows[0];
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        data: IEventPersonInsertData,
    ): Promise<IEventPerson> {
        const rows = await tx.insert(eventPersonTable).values(data).returning();

        return rows[0];
    }

    async updateById(
        id: string,
        data: IEventPersonUpdateData,
    ): Promise<IEventPerson | null> {
        const rows = await this.databaseService.client
            .update(eventPersonTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(eventPersonTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: IEventPersonUpdateData,
    ): Promise<IEventPerson | null> {
        const rows = await tx
            .update(eventPersonTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(eventPersonTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async summarizeByEventId(eventId: string): Promise<IEventPeopleSummary> {
        const client = this.databaseService.client;
        const inEvent = eq(eventPersonTable.eventId, eventId);
        const [byType, byStage, mismatches] = await Promise.all([
            client
                .select({ typeId: eventPersonTable.typeId, count: count() })
                .from(eventPersonTable)
                .where(inEvent)
                .groupBy(eventPersonTable.typeId)
                .orderBy(asc(eventPersonTable.typeId)),
            client
                .select({
                    workflowId: eventPersonTable.workflowId,
                    stageId: eventPersonTable.stageId,
                    count: count(),
                })
                .from(eventPersonTable)
                .where(inEvent)
                .groupBy(eventPersonTable.workflowId, eventPersonTable.stageId)
                .orderBy(
                    asc(eventPersonTable.workflowId),
                    asc(eventPersonTable.stageId),
                ),
            client
                .select({ total: count() })
                .from(eventPersonTable)
                .where(
                    and(
                        inEvent,
                        sql`exists (select 1 from ${personIdentityMismatchTable} where ${personIdentityMismatchTable.resolvedAt} is null and (${personIdentityMismatchTable.keptPersonId} = ${eventPersonTable.personId} or ${personIdentityMismatchTable.otherPersonId} = ${eventPersonTable.personId}))`,
                    ),
                ),
        ]);

        return {
            total: byType.reduce((sum, row) => sum + row.count, 0),
            byType,
            byStage,
            unresolvedMismatches: mismatches[0]?.total ?? 0,
        };
    }

    async countByWorkflowId(workflowId: string): Promise<number> {
        const rows = await this.databaseService.client
            .select({ total: count() })
            .from(eventPersonTable)
            .where(eq(eventPersonTable.workflowId, workflowId));

        return rows[0]?.total ?? 0;
    }

    async countByStageId(stageId: string): Promise<number> {
        const rows = await this.databaseService.client
            .select({ total: count() })
            .from(eventPersonTable)
            .where(eq(eventPersonTable.stageId, stageId));

        return rows[0]?.total ?? 0;
    }

    async findEventPersonIdsByFilter({
        eventId,
        stageId,
        teamId,
        search,
    }: {
        eventId: string;
        stageId?: string;
        teamId?: string;
        search?: string;
    }): Promise<string[]> {
        const filters = [eq(eventPersonTable.eventId, eventId)];
        if (stageId) {
            filters.push(eq(eventPersonTable.stageId, stageId));
        }
        if (teamId) {
            filters.push(eq(eventPersonTable.teamId, teamId));
        }
        if (search) {
            const pattern = this.personSearchUtil.containsPattern(search);
            const searchFilter = or(
                ilike(personTable.name, pattern),
                ilike(personTable.email, pattern),
            );
            if (searchFilter) {
                filters.push(searchFilter);
            }
        }
        const rows = await this.databaseService.client
            .select({ id: eventPersonTable.id })
            .from(eventPersonTable)
            .innerJoin(
                personTable,
                eq(eventPersonTable.personId, personTable.id),
            )
            .where(and(...filters));

        return rows.map(r => r.id);
    }

    async findDetailsByIds(ids: string[]): Promise<IEventPersonDetail[]> {
        if (!ids.length) {
            return [];
        }
        const rows = await this.databaseService.client
            .select(this.detailColumns())
            .from(eventPersonTable)
            .innerJoin(
                personTable,
                eq(eventPersonTable.personId, personTable.id),
            )
            .where(inArray(eventPersonTable.id, ids));

        return rows;
    }
}
