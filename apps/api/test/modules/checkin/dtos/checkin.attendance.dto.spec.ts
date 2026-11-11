import type { CheckinAttendanceDto } from '@modules/checkin/dtos/checkin.attendance.dto';
import type { CheckinAttendanceDto as ContractCheckinAttendanceDto } from '@hr-event/contracts';

describe('CheckinAttendanceDto (parity)', () => {
    it('matches the contract shape', () => {
        expectTypeOf<CheckinAttendanceDto>().toExtend<ContractCheckinAttendanceDto>();
    });
});
