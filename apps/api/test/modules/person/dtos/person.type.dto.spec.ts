import type { PersonTypeDto as ContractPersonTypeDto } from '@hr-event/contracts';
import type { PersonTypeDto } from '@modules/person/dtos/person.type.dto';

describe('PersonTypeDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<PersonTypeDto>().toExtend<ContractPersonTypeDto>();
    });
});
