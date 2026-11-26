import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAuthStatusCodeError } from '@modules/auth/enums/auth.status-code.enum';

/**
 * Raised when an auth session cookie is expired, tampered or invalid.
 * @public
 */
export class AuthSessionExpiredException extends AppBaseException {
    readonly module = 'auth';
    readonly statusCode = EnumAuthStatusCodeError.sessionExpired;
    readonly statusCodeKey = EnumAuthStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNAUTHORIZED;

    constructor(
        message = 'Auth session is invalid or expired',
        metadata?: Record<string, unknown>,
    ) {
        super(message, { metadata });
    }
}
