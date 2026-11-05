import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumStaffStatusCodeError } from '@modules/staff/enums/staff.status-code.enum';

/**
 * Raised when the Discord ID is not a club member.
 * @public
 */
export class StaffMemberRequiredException extends AppBaseException {
    readonly module = 'staff';
    readonly statusCode = EnumStaffStatusCodeError.memberRequired;
    readonly statusCodeKey = EnumStaffStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The Discord ID is not a club member');
    }
}
