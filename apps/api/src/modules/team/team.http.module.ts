import { Module } from '@nestjs/common';
import { McidModule } from '@common/mcid/mcid.module';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { TeamCommentHttpService } from '@modules/team/services/team.comment.http.service';
import { TeamHttpService } from '@modules/team/services/team.http.service';

@Module({
    controllers: [],
    providers: [TeamHttpService, TeamCommentHttpService],
    exports: [TeamHttpService, TeamCommentHttpService],
    imports: [TeamDomainModule, McidModule],
})
export class TeamHttpModule {}
