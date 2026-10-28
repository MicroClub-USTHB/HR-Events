import { Module } from '@nestjs/common';
import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { DiscordLayoutDomain } from '@modules/discord/domains/discord.layout.domain';
import { DiscordRepositoryModule } from '@modules/discord/discord.repository.module';
import { DiscordLayoutUtil } from '@modules/discord/utils/discord.layout.util';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

@Module({
    controllers: [],
    providers: [
        DiscordDomain,
        DiscordLayoutDomain,
        DiscordUtil,
        DiscordLayoutUtil,
    ],
    exports: [
        DiscordDomain,
        DiscordLayoutDomain,
        DiscordUtil,
        DiscordLayoutUtil,
    ],
    imports: [DiscordRepositoryModule, EventDomainModule],
})
export class DiscordDomainModule {}
