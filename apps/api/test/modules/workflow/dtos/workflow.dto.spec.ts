import type { WorkflowDto as ContractWorkflowDto } from '@hr-event/contracts';
import type { WorkflowDto } from '@modules/workflow/dtos/workflow.dto';

describe('WorkflowDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<WorkflowDto>().toExtend<ContractWorkflowDto>();
    });
});
