import { Injectable } from '@nestjs/common';
import type { DiscordLayoutDto } from '@modules/discord/dtos/discord.layout.dto';
import type { IDiscordLayout } from '@modules/discord/interfaces/discord.layout.interface';

@Injectable()
export class DiscordLayoutUtil {
    mapDto(layout: IDiscordLayout): DiscordLayoutDto {
        return {
            id: layout.id,
            name: layout.name,
            definition: layout.definition,
            updatedBy: layout.updatedBy,
            updatedAt: layout.updatedAt.toISOString(),
        };
    }
}
