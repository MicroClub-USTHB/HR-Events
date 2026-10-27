import type { EventPhaseDto as ContractEventPhaseDto } from '@hr-event/contracts';
import type { EventPhaseDto } from '@modules/event/dtos/event.phase.dto';

describe('EventPhaseDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<EventPhaseDto>().toExtend<ContractEventPhaseDto>();
    });
});
