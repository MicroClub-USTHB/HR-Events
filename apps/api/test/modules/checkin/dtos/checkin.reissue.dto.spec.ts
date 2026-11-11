import type { CheckinReissueDto } from '@modules/checkin/dtos/checkin.reissue.dto';
import type { CheckinReissueResponseDto as ContractCheckinReissueResponseDto } from '@hr-event/contracts';

describe('CheckinReissueDto (parity)', () => {
    it('matches the contract shape', () => {
        expectTypeOf<CheckinReissueDto>().toExtend<ContractCheckinReissueResponseDto>();
    });
});
