import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type { DiscordCreateRequestDto } from '@modules/discord/dtos/request/discord.create.request.dto';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import type { IDiscordRepository } from '@modules/discord/interfaces/discord.repository.interface';
import { discordTable } from '@modules/discord/tables/discord.table';

@Injectable()
export class DiscordRepository implements IDiscordRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<IResponsePaginationReturn<IDiscord>> {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(discordTable)
                .orderBy(desc(discordTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(discordTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IDiscord | null> {
        const rows = await this.databaseService.client
            .select()
            .from(discordTable)
            .where(eq(discordTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(dto: DiscordCreateRequestDto): Promise<IDiscord> {
        const rows = await this.databaseService.client
            .insert(discordTable)
            .values(dto)
            .returning();

        return rows[0] as IDiscord;
    }
}
