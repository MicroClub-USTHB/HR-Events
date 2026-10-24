import { Module } from '@nestjs/common';
import { DiscordRepository } from '@modules/discord/repositories/discord.repository';

@Module({
    controllers: [],
    providers: [DiscordRepository],
    exports: [DiscordRepository],
    imports: [],
})
export class DiscordRepositoryModule {}
