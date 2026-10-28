import { Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IDiscord,
    IDiscordLinkData,
    IDiscordPatch,
} from '@modules/discord/interfaces/discord.interface';
import type { IDiscordRepository } from '@modules/discord/interfaces/discord.repository.interface';
import { discordTable } from '@modules/discord/tables/discord.table';

@Injectable()
export class DiscordRepository implements IDiscordRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findOneByEventId(eventId: string): Promise<IDiscord | null> {
        const rows = await this.databaseService.client
            .select()
            .from(discordTable)
            .where(eq(discordTable.eventId, eventId))
            .limit(1);

        return rows[0] ?? null;
    }

    async upsertByEventId(
        eventId: string,
        { guildId, inviteUrl }: IDiscordLinkData,
    ): Promise<IDiscord> {
        const keepWhenSameGuild = (column: PgColumn, reset: string) =>
            sql`CASE WHEN ${discordTable.guildId} = ${guildId} THEN ${column} ELSE ${sql.raw(reset)} END`;
        const rows = await this.databaseService.client
            .insert(discordTable)
            .values({ eventId, guildId, inviteUrl })
            .onConflictDoUpdate({
                target: discordTable.eventId,
                set: {
                    guildId,
                    inviteUrl,
                    categoryId: keepWhenSameGuild(
                        discordTable.categoryId,
                        'NULL',
                    ),
                    scheduledEventId: keepWhenSameGuild(
                        discordTable.scheduledEventId,
                        'NULL',
                    ),
                    provisionedAt: keepWhenSameGuild(
                        discordTable.provisionedAt,
                        'NULL',
                    ),
                    resources: keepWhenSameGuild(
                        discordTable.resources,
                        `'{"categories":[],"roles":[]}'::jsonb`,
                    ),
                    updatedAt: new Date(),
                },
            })
            .returning();

        return rows[0] as IDiscord;
    }

    async updateByEventId(
        eventId: string,
        patch: IDiscordPatch,
    ): Promise<IDiscord | null> {
        const rows = await this.databaseService.client
            .update(discordTable)
            .set({ ...patch, updatedAt: new Date() })
            .where(eq(discordTable.eventId, eventId))
            .returning();

        return rows[0] ?? null;
    }

    async deleteOneByEventId(eventId: string): Promise<IDiscord | null> {
        const rows = await this.databaseService.client
            .delete(discordTable)
            .where(eq(discordTable.eventId, eventId))
            .returning();

        return rows[0] ?? null;
    }
}
