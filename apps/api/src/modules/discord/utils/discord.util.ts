import { Injectable } from '@nestjs/common';
import type { DiscordDto } from '@modules/discord/dtos/discord.dto';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';

@Injectable()
export class DiscordUtil {
    mapDto(discord: IDiscord): DiscordDto {
        return { id: discord.id, name: discord.name };
    }
}
