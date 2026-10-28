import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { DiscordProvisionDomain } from '@modules/discord/domains/discord.provision.domain';
import { DiscordLayoutDomain } from '@modules/discord/domains/discord.layout.domain';
import { DiscordRepositoryModule } from '@modules/discord/discord.repository.module';
import { DiscordLayoutUtil } from '@modules/discord/utils/discord.layout.util';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

@Module({
    controllers: [],
    providers: [
        DiscordDomain,
        DiscordProvisionDomain,
        DiscordLayoutDomain,
        DiscordUtil,
        DiscordLayoutUtil,
    ],
    exports: [
        DiscordDomain,
        DiscordProvisionDomain,
        DiscordLayoutDomain,
        DiscordUtil,
        DiscordLayoutUtil,
    ],
    imports: [DiscordRepositoryModule, EventDomainModule, McidModule],
})
export class DiscordDomainModule {}
