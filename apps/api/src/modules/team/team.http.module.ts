import { Module } from '@nestjs/common';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { TeamHttpService } from '@modules/team/services/team.http.service';

@Module({
    controllers: [],
    providers: [TeamHttpService],
    exports: [TeamHttpService],
    imports: [TeamDomainModule],
})
export class TeamHttpModule {}
