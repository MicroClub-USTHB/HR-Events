import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

/**
 * Raised when the requested email does not exist.
 * @public
 */
export class EmailNotFoundException extends AppBaseException {
    readonly module = 'email';
    readonly statusCode = EnumEmailStatusCodeError.notFound;
    readonly statusCodeKey = EnumEmailStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Email not found');
    }
}
