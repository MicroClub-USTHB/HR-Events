import { Module } from '@nestjs/common';
import { WorkflowHttpService } from '@modules/workflow/services/workflow.http.service';
import { WorkflowDomainModule } from '@modules/workflow/workflow.domain.module';

@Module({
    controllers: [],
    providers: [WorkflowHttpService],
    exports: [WorkflowHttpService],
    imports: [WorkflowDomainModule],
})
export class WorkflowHttpModule {}
