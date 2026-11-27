import { Module } from '@nestjs/common';
import { TeamCommentRepository } from '@modules/team/repositories/team.comment.repository';
import { TeamRepository } from '@modules/team/repositories/team.repository';

@Module({
    controllers: [],
    providers: [TeamRepository, TeamCommentRepository],
    exports: [TeamRepository, TeamCommentRepository],
    imports: [],
})
export class TeamRepositoryModule {}
