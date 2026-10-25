import { HttpStatus } from '@nestjs/common';
import { EnumAppStatusCodeError } from '@app/enums/app.status-code.enum';
import { AppBaseException } from '@app/exceptions/app.base.exception';

/**
 * Raised when an authenticated user lacks the permission required for a route.
 * @public
 */
export class AppForbiddenException extends AppBaseException {
    readonly module = 'app';
    readonly statusCode = EnumAppStatusCodeError.forbidden;
    readonly statusCodeKey = EnumAppStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.FORBIDDEN;

    constructor(message = 'Access forbidden: missing required permission') {
        super(message);
    }
}
