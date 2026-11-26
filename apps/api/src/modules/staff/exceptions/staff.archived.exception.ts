import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumStaffStatusCodeError } from '@modules/staff/enums/staff.status-code.enum';

/**
 * Raised when an archived staff record would change.
 * @public
 */
export class StaffArchivedException extends AppBaseException {
    readonly module = 'staff';
    readonly statusCode = EnumStaffStatusCodeError.archived;
    readonly statusCodeKey = EnumStaffStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The staff record is archived');
    }
}
