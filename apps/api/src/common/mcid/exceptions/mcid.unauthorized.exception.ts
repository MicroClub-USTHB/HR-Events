import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';

/**
 * Raised when MCID rejects project credentials or scopes (401/403).
 * @public
 */
export class McidUnauthorizedException extends AppBaseException {
    readonly module = 'mcid';
    readonly statusCode = EnumMcidStatusCodeError.unauthorized;
    readonly statusCodeKey = EnumMcidStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNAUTHORIZED;

    constructor(message = 'MCID refused credentials or scope') {
        super(message);
    }
}
