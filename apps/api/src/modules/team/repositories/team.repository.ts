import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, isNull } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    ITeam,
    ITeamInsertData,
    ITeamUpdateData,
} from '@modules/team/interfaces/team.interface';
import type {
    ITeamListOptions,
    ITeamRepository,
} from '@modules/team/interfaces/team.repository.interface';
import { teamTable } from '@modules/team/tables/team.table';

@Injectable()
export class TeamRepository implements ITeamRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        { eventId }: ITeamListOptions,
    ): Promise<IResponsePaginationReturn<ITeam>> {
        const filters = [
            eq(teamTable.eventId, eventId),
            isNull(teamTable.archivedAt),
        ];
        const where = and(...filters);
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(teamTable)
                .where(where)
                .orderBy(asc(teamTable.createdAt), asc(teamTable.id))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(teamTable).where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<ITeam | null> {
        const rows = await this.databaseService.client
            .select()
            .from(teamTable)
            .where(eq(teamTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: ITeamInsertData): Promise<ITeam> {
        const rows = await this.databaseService.client
            .insert(teamTable)
            .values(data)
            .returning();

        return rows[0] as ITeam;
    }

    async updateById(id: string, data: ITeamUpdateData): Promise<ITeam | null> {
        const rows = await this.databaseService.client
            .update(teamTable)
            .set({ ...data, updatedAt: new Date() })
            .where(and(eq(teamTable.id, id), isNull(teamTable.archivedAt)))
            .returning();

        return rows[0] ?? null;
    }

    async archiveById(id: string): Promise<ITeam | null> {
        const now = new Date();
        const rows = await this.databaseService.client
            .update(teamTable)
            .set({ archivedAt: now, updatedAt: now })
            .where(and(eq(teamTable.id, id), isNull(teamTable.archivedAt)))
            .returning();

        return rows[0] ?? null;
    }

    async approveById(id: string): Promise<ITeam | null> {
        const now = new Date();
        const rows = await this.databaseService.client
            .update(teamTable)
            .set({ approvedAt: now, updatedAt: now })
            .where(and(eq(teamTable.id, id), isNull(teamTable.archivedAt)))
            .returning();

        return rows[0] ?? null;
    }

    async findAllByEventId(eventId: string): Promise<ITeam[]> {
        return this.databaseService.client
            .select()
            .from(teamTable)
            .where(eq(teamTable.eventId, eventId))
            .orderBy(asc(teamTable.name));
    }

    async findByIds(ids: string[]): Promise<ITeam[]> {
        if (!ids.length) {
            return [];
        }
        return this.databaseService.client
            .select()
            .from(teamTable)
            .where(inArray(teamTable.id, ids));
    }
}
