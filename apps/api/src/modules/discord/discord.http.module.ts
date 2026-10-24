import { Module } from '@nestjs/common';
import { DiscordDomainModule } from '@modules/discord/discord.domain.module';
import { DiscordHttpService } from '@modules/discord/services/discord.http.service';

@Module({
    controllers: [],
    providers: [DiscordHttpService],
    exports: [DiscordHttpService],
    imports: [DiscordDomainModule],
})
export class DiscordHttpModule {}
