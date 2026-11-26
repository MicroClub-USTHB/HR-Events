import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumCheckinStatusCodeError } from '@modules/checkin/enums/checkin.status-code.enum';

/**
 * Raised when a scan presents an unknown token, or a token is reissued for an
 * event person that holds none.
 * @public
 */
export class CheckinTokenNotFoundException extends AppBaseException {
    readonly module = 'checkin';
    readonly statusCode = EnumCheckinStatusCodeError.notFound;
    readonly statusCodeKey = EnumCheckinStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('QR token not found');
    }
}
