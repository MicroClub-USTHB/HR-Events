import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAuthStatusCodeError } from '@modules/auth/enums/auth.status-code.enum';

/**
 * Raised when an authenticated member holds none of the required dashboard event permissions.
 * @public
 */
export class AuthNoDashboardAccessException extends AppBaseException {
    readonly module = 'auth';
    readonly statusCode = EnumAuthStatusCodeError.noDashboardAccess;
    readonly statusCodeKey = EnumAuthStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.FORBIDDEN;

    constructor(
        message = 'Member holds no event permissions for dashboard access',
        metadata?: Record<string, unknown>,
    ) {
        super(message, { metadata });
    }
}
