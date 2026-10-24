import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAuthStatusCodeError } from '@modules/auth/enums/auth.status-code.enum';

/**
 * Raised when OAuth state is missing, invalid or expired.
 * @public
 */
export class AuthInvalidStateException extends AppBaseException {
    readonly module = 'auth';
    readonly statusCode = EnumAuthStatusCodeError.invalidState;
    readonly statusCodeKey = EnumAuthStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor(
        message = 'Invalid or expired auth state',
        metadata?: Record<string, unknown>,
    ) {
        super(message, { metadata });
    }
}
