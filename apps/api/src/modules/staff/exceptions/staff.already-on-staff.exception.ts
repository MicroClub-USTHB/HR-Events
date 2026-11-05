import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumStaffStatusCodeError } from '@modules/staff/enums/staff.status-code.enum';

/**
 * Raised when the member is already on the staff of this event.
 * @public
 */
export class StaffAlreadyOnStaffException extends AppBaseException {
    readonly module = 'staff';
    readonly statusCode = EnumStaffStatusCodeError.alreadyOnStaff;
    readonly statusCodeKey = EnumStaffStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The member is already on the staff of this event');
    }
}
