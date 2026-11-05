import type { StaffDto as ContractStaffDto } from '@hr-event/contracts';
import type { StaffDto } from '@modules/staff/dtos/staff.dto';

describe('StaffDto', () => {
    it('is assignable to the wire type in @hr-event/contracts', () => {
        expectTypeOf<StaffDto>().toExtend<ContractStaffDto>();
    });

    it('is exactly the wire type in @hr-event/contracts', () => {
        expectTypeOf<ContractStaffDto>().toExtend<StaffDto>();
    });
});
