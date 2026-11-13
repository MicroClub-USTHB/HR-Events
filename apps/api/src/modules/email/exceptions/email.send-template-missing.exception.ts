import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

/**
 * Raised when no template resolves for a send or its preview.
 * @public
 */
export class EmailSendTemplateMissingException extends AppBaseException {
    readonly module = 'email';
    readonly statusCode = EnumEmailStatusCodeError.sendTemplateMissing;
    readonly statusCodeKey = EnumEmailStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('No email template resolves for this event, type and kind');
    }
}
