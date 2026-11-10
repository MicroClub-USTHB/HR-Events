import type { WorkflowStageDto as ContractWorkflowStageDto } from '@hr-event/contracts';
import type { WorkflowStageDto } from '@modules/workflow/dtos/workflow.stage.dto';

describe('WorkflowStageDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<WorkflowStageDto>().toExtend<ContractWorkflowStageDto>();
    });
});
