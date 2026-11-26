import type { CheckinScanDto } from '@modules/checkin/dtos/checkin.scan.dto';
import type { CheckinScanResponseDto as ContractCheckinScanResponseDto } from '@hr-event/contracts';

describe('CheckinScanDto (parity)', () => {
    it('matches the contract shape', () => {
        expectTypeOf<CheckinScanDto>().toExtend<ContractCheckinScanResponseDto>();
    });
});
