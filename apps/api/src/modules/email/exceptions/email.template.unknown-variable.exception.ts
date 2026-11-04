import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEmailStatusCodeError } from '@modules/email/enums/email.status-code.enum';

/**
 * Raised when a template uses a variable that is not allowed; names the offenders and the allowed list.
 * @public
 */
export class EmailTemplateUnknownVariableException extends AppBaseException {
    readonly module = 'email';
    readonly statusCode = EnumEmailStatusCodeError.unknownVariable;
    readonly statusCodeKey = EnumEmailStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor(unknown: string[], allowed: readonly string[]) {
        super(`Unknown template variable: ${unknown.join(', ')}`, {
            metadata: { unknown, allowed },
        });
    }
}
