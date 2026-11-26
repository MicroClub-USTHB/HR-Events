import { Module } from '@nestjs/common';
import { StageTransitionRepository } from '@modules/workflow/repositories/workflow.transition.repository';
import { WorkflowRepository } from '@modules/workflow/repositories/workflow.repository';
import { WorkflowStageRepository } from '@modules/workflow/repositories/workflow.stage.repository';

@Module({
    controllers: [],
    providers: [
        WorkflowRepository,
        WorkflowStageRepository,
        StageTransitionRepository,
    ],
    exports: [
        WorkflowRepository,
        WorkflowStageRepository,
        StageTransitionRepository,
    ],
    imports: [],
})
export class WorkflowRepositoryModule {}
