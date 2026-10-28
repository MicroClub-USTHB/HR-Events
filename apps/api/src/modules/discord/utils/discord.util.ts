import { Injectable } from '@nestjs/common';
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
            channels: discord.resources.channels,
            roles: discord.resources.roles,
        };
    }
}
