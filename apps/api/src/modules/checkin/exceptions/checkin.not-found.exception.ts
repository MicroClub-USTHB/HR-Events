import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumCheckinStatusCodeError } from '@modules/checkin/enums/checkin.status-code.enum';

/**
 * Raised when the requested checkin does not exist.
 * @public
 */
export class CheckinNotFoundException extends AppBaseException {
    readonly module = 'checkin';
    readonly statusCode = EnumCheckinStatusCodeError.notFound;
    readonly statusCodeKey = EnumCheckinStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Checkin not found');
    }
}
