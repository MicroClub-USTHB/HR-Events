import { Module } from '@nestjs/common';
import { DatabaseModule } from '@common/database/database.module';
import { EventDomainModule } from '@modules/event/event.domain.module';
import { PersonDomainModule } from '@modules/person/person.domain.module';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';
import { WorkflowRepositoryModule } from '@modules/workflow/workflow.repository.module';

@Module({
    controllers: [],
    providers: [WorkflowDomain, WorkflowUtil],
    exports: [WorkflowDomain, WorkflowUtil],
    imports: [
        WorkflowRepositoryModule,
        EventDomainModule,
        PersonDomainModule,
        DatabaseModule,
    ],
})
export class WorkflowDomainModule {}
