import type { EventPersonDto as ContractEventPersonDto } from '@hr-event/contracts';
import type { EventPersonDto } from '@modules/person/dtos/person.event-person.dto';

describe('EventPersonDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<EventPersonDto>().toExtend<ContractEventPersonDto>();
    });
});
