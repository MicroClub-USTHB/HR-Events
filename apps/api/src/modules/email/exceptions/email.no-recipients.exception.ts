import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

/**
 * Raised when a send has nobody to deliver to.
 * @public
 */
export class EmailNoRecipientsException extends AppBaseException {
    readonly module = 'email';
    readonly statusCode = EnumEmailStatusCodeError.noRecipients;
    readonly statusCodeKey = EnumEmailStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('No recipients to send to');
    }
}
