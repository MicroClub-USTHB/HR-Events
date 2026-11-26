import { Injectable } from '@nestjs/common';
import { asc, count, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IDiscordLayout,
    IDiscordLayoutWriteData,
} from '@modules/discord/interfaces/discord.layout.interface';
import type { IDiscordLayoutRepository } from '@modules/discord/interfaces/discord.layout.repository.interface';
import { discordLayoutTable } from '@modules/discord/tables/discord.layout.table';

@Injectable()
export class DiscordLayoutRepository implements IDiscordLayoutRepository {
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
        IResponsePaginationReturn<IDiscordLayout>
    > {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(discordLayoutTable)
                .orderBy(asc(discordLayoutTable.name))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(discordLayoutTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IDiscordLayout | null> {
        const rows = await this.databaseService.client
            .select()
            .from(discordLayoutTable)
            .where(eq(discordLayoutTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(data: IDiscordLayoutWriteData): Promise<IDiscordLayout> {
        const rows = await this.databaseService.client
            .insert(discordLayoutTable)
            .values(data)
            .returning();

        return rows[0] as IDiscordLayout;
    }

    async updateById(
        id: string,
        data: IDiscordLayoutWriteData,
    ): Promise<IDiscordLayout | null> {
        const rows = await this.databaseService.client
            .update(discordLayoutTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(discordLayoutTable.id, id))
            .returning();

        return rows[0] ?? null;
    }

    async deleteOneById(id: string): Promise<IDiscordLayout | null> {
        const rows = await this.databaseService.client
            .delete(discordLayoutTable)
            .where(eq(discordLayoutTable.id, id))
            .returning();

        return rows[0] ?? null;
    }
}
