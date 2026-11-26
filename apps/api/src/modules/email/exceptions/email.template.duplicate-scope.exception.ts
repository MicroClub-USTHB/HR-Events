import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

/**
 * Raised when a template already exists for that event, person type and kind.
 * @public
 */
export class EmailTemplateDuplicateScopeException extends AppBaseException {
    readonly module = 'email';
    readonly statusCode = EnumEmailStatusCodeError.duplicateScope;
    readonly statusCodeKey = EnumEmailStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A template for this scope and kind already exists');
    }
}
