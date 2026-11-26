import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

/**
 * Raised when the requested email template does not exist.
 * @public
 */
export class EmailTemplateNotFoundException extends AppBaseException {
    readonly module = 'email';
    readonly statusCode = EnumEmailStatusCodeError.notFound;
    readonly statusCodeKey = EnumEmailStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Email template not found');
    }
}
