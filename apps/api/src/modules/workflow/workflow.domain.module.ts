import { Module } from '@nestjs/common';
import { WorkflowDomain } from '@modules/workflow/domains/workflow.domain';
import { WorkflowRepositoryModule } from '@modules/workflow/workflow.repository.module';
import { WorkflowUtil } from '@modules/workflow/utils/workflow.util';

@Module({
    controllers: [],
    providers: [WorkflowDomain, WorkflowUtil],
    exports: [WorkflowDomain, WorkflowUtil],
    imports: [WorkflowRepositoryModule],
})
export class WorkflowDomainModule {}
