import type { StageTransitionDto as ContractStageTransitionDto } from '@hr-event/contracts';
import type { StageTransitionDto } from '@modules/workflow/dtos/workflow.transition.dto';

describe('StageTransitionDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<StageTransitionDto>().toExtend<ContractStageTransitionDto>();
    });
});
