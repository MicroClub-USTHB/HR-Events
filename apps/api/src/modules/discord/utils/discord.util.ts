import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
    DiscordEventNameToken,
    DiscordNameMaxLength,
} from '@modules/discord/constants/discord.constant';
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';

@Injectable()
export class DiscordUtil {
    mapDto(discord: IDiscord): DiscordDto {
        return {
            eventId: discord.eventId,
            guildId: discord.guildId,
            inviteUrl: discord.inviteUrl,
            categoryId: discord.categoryId,
            scheduledEventId: discord.scheduledEventId,
            provisionedAt: discord.provisionedAt?.toISOString() ?? null,
            categories: discord.resources.categories,
            roles: discord.resources.roles,
        };
    }

    resolveName(name: string, eventName: string): string {
        return name
            .replaceAll(DiscordEventNameToken, eventName)
            .trim()
            .slice(0, DiscordNameMaxLength);
    }

    buildIdempotencyKey(
        { eventId, guildId }: Pick<IDiscord, 'eventId' | 'guildId'>,
        kind: 'category' | 'channel' | 'role' | 'invite' | 'scheduled-event',
        itemName = '',
    ): string {
        const item = itemName
            ? `:${createHash('sha256').update(itemName).digest('hex').slice(0, 16)}`
            : '';

        return `${eventId}:${guildId}:${kind}${item}`;
    }
}
