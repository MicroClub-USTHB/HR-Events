import type { PersonDto as ContractPersonDto } from '@hr-event/contracts';
import type { PersonDto } from '@modules/person/dtos/person.dto';

describe('PersonDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<PersonDto>().toExtend<ContractPersonDto>();
    });
});
