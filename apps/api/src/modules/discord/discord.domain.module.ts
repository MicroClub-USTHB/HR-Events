import { Module } from '@nestjs/common';
import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import { DiscordRepositoryModule } from '@modules/discord/discord.repository.module';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

@Module({
    controllers: [],
    providers: [DiscordDomain, DiscordUtil],
    exports: [DiscordDomain, DiscordUtil],
    imports: [DiscordRepositoryModule],
})
export class DiscordDomainModule {}
