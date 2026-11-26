import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumStaffStatusCodeError } from '@modules/staff/enums/staff.status-code.enum';

/**
 * Raised when the requested staff record does not exist.
 * @public
 */
export class StaffNotFoundException extends AppBaseException {
    readonly module = 'staff';
    readonly statusCode = EnumStaffStatusCodeError.notFound;
    readonly statusCodeKey = EnumStaffStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Staff record not found');
    }
}
