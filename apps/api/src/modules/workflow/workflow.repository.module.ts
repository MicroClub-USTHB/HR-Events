import { Module } from '@nestjs/common';
import { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';

@Module({
    controllers: [],
    providers: [WorkflowRepository],
    exports: [WorkflowRepository],
    imports: [],
})
export class WorkflowRepositoryModule {}
