import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumCheckinStatusCodeError } from '@modules/checkin/enums/checkin.status-code.enum';

/**
 * Raised when the scanned event person has not reached an accepted stage.
 * @public
 */
export class CheckinNotAcceptedException extends AppBaseException {
    readonly module = 'checkin';
    readonly statusCode = EnumCheckinStatusCodeError.notAccepted;
    readonly statusCodeKey = EnumCheckinStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Event person is not accepted');
    }
}
