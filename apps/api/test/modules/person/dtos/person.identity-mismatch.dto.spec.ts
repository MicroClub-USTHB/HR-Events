import type {
    PersonMismatchDto as ContractPersonMismatchDto,
    ResolvedPersonMismatchDto as ContractResolvedPersonMismatchDto,
} from '@hr-event/contracts';
import type {
    PersonIdentityMismatchDto,
    PersonIdentityMismatchResolvedDto,
} from '@modules/person/dtos/person.identity-mismatch.dto';

describe('PersonIdentityMismatchDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<PersonIdentityMismatchDto>().toExtend<ContractPersonMismatchDto>();
    });

    it('resolved shape is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<PersonIdentityMismatchResolvedDto>().toExtend<ContractResolvedPersonMismatchDto>();
    });
});
