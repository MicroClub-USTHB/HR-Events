import { Module } from '@nestjs/common';
import { CheckinDomain } from '@modules/checkin/domains/checkin.domain';
import { CheckinUtil } from '@modules/checkin/utils/checkin.util';
import { CheckinRepositoryModule } from '@modules/checkin/checkin.repository.module';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { TeamDomainModule } from '@modules/team/team.domain.module';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';

@Module({
    controllers: [],
    providers: [CheckinDomain, CheckinUtil],
    exports: [CheckinDomain, CheckinUtil],
    imports: [
        CheckinRepositoryModule,
        PersonDomainModule,
        TeamDomainModule,
        WorkflowDomainModule,
    ],
})
export class CheckinDomainModule {}
