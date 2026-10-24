import { Module } from '@nestjs/common';
import { TeamRepository } from '@modules/team/repositories/team.repository';

@Module({
    controllers: [],
    providers: [TeamRepository],
    exports: [TeamRepository],
    imports: [],
})
export class TeamRepositoryModule {}
