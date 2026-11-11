import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumCheckinStatusCodeError } from '@modules/checkin/enums/checkin.status-code.enum';

/**
 * Raised when a valid token is scanned for another event than the one it is bound to.
 * @public
 */
export class CheckinWrongEventException extends AppBaseException {
    readonly module = 'checkin';
    readonly statusCode = EnumCheckinStatusCodeError.wrongEvent;
    readonly statusCodeKey = EnumCheckinStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('QR token belongs to another event');
    }
}
