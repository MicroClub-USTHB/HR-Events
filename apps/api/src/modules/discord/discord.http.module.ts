import { Module } from '@nestjs/common';
import { DiscordDomainModule } from '@modules/discord/discord.domain.module';
import { DiscordHttpService } from '@modules/discord/services/discord.http.service';
import { DiscordLayoutHttpService } from '@modules/discord/services/discord.layout.http.service';

@Module({
    controllers: [],
    providers: [DiscordHttpService, DiscordLayoutHttpService],
    exports: [DiscordHttpService, DiscordLayoutHttpService],
    imports: [DiscordDomainModule],
})
export class DiscordHttpModule {}
