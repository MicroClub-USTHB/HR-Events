import { Module } from '@nestjs/common';
import { DiscordLayoutRepository } from '@modules/discord/repositories/discord.layout.repository';
import { DiscordRepository } from '@modules/discord/repositories/discord.repository';

@Module({
    controllers: [],
    providers: [DiscordRepository, DiscordLayoutRepository],
    exports: [DiscordRepository, DiscordLayoutRepository],
    imports: [],
})
export class DiscordRepositoryModule {}
