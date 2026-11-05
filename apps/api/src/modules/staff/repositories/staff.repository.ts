import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, ilike, isNull } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IStaff,
    IStaffInsertData,
    IStaffUpdateData,
} from '@modules/staff/interfaces/staff.interface';
import type {
    IStaffListOptions,
    IStaffRepository,
} from '@modules/staff/interfaces/staff.repository.interface';
import { staffTable } from '@modules/staff/tables/staff.table';

@Injectable()
export class StaffRepository implements IStaffRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        { eventId, department, search }: IStaffListOptions,
    ): Promise<IResponsePaginationReturn<IStaff>> {
        const filters = [
            eq(staffTable.eventId, eventId),
            isNull(staffTable.archivedAt),
        ];
        if (department) {
            filters.push(eq(staffTable.department, department));
        }
        if (search) {
            // `%`, `_` and `\` in the term match themselves literally.
            const escaped = search.replace(/[\\%_]/g, c => `\\${c}`);
            filters.push(ilike(staffTable.discordId, `%${escaped}%`));
        }
        const where = and(...filters);
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(staffTable)
                .where(where)
                .orderBy(asc(staffTable.createdAt), asc(staffTable.id))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(staffTable).where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IStaff | null> {
        const rows = await this.databaseService.client
            .select()
            .from(staffTable)
            .where(eq(staffTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: IStaffInsertData): Promise<IStaff> {
        const rows = await this.databaseService.client
            .insert(staffTable)
            .values(data)
            .returning();

        return rows[0] as IStaff;
    }

    async updateById(
        id: string,
        data: IStaffUpdateData,
    ): Promise<IStaff | null> {
        const rows = await this.databaseService.client
            .update(staffTable)
            .set({ ...data, updatedAt: new Date() })
            .where(and(eq(staffTable.id, id), isNull(staffTable.archivedAt)))
            .returning();

        return rows[0] ?? null;
    }

    async archiveById(id: string): Promise<IStaff | null> {
        const now = new Date();
        const rows = await this.databaseService.client
            .update(staffTable)
            .set({ archivedAt: now, updatedAt: now })
            .where(and(eq(staffTable.id, id), isNull(staffTable.archivedAt)))
            .returning();

        return rows[0] ?? null;
    }
}
