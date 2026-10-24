import { Module } from '@nestjs/common';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';

@Module({
    controllers: [],
    providers: [WorkflowHttpService],
    exports: [WorkflowHttpService],
    imports: [WorkflowDomainModule],
})
export class WorkflowHttpModule {}
