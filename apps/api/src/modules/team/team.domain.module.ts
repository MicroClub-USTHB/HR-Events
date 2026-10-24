import { Module } from '@nestjs/common';
import { TeamDomain } from '@modules/team/domains/team.domain';
import { TeamRepositoryModule } from '@modules/team/team.repository.module';
import { TeamUtil } from '@modules/team/utils/team.util';

@Module({
    controllers: [],
    providers: [TeamDomain, TeamUtil],
    exports: [TeamDomain, TeamUtil],
    imports: [TeamRepositoryModule],
})
export class TeamDomainModule {}
