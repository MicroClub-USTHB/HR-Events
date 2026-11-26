import { Module } from '@nestjs/common';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamRepositoryModule } from '@modules/team/team.repository.module';
import { TeamUtil } from '@modules/team/utils/team.util';

@Module({
    controllers: [],
    providers: [TeamDomain, TeamUtil],
    exports: [TeamDomain, TeamUtil],
    imports: [TeamRepositoryModule, EventDomainModule],
})
export class TeamDomainModule {}
