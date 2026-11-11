import type { CheckinPersonDto } from '@modules/checkin/dtos/checkin.person.dto';
import type { CheckinPersonDto as ContractCheckinPersonDto } from '@hr-event/contracts';

describe('CheckinPersonDto (parity)', () => {
    it('matches the contract shape', () => {
        expectTypeOf<CheckinPersonDto>().toExtend<ContractCheckinPersonDto>();
    });
});
