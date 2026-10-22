import type { EventDto as ContractEventDto } from '@hr-event/contracts';
import type { EventDto } from '@modules/event/dtos/event.dto';

describe('EventDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<EventDto>().toExtend<ContractEventDto>();
    });
});
