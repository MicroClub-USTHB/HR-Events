import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';

/**
 * Raised when MCID rejects project credentials or scopes (401/403).
 * Answers 502: it is the platform's MCID access that failed, never the staff session,
 * and a 401 would sign the staff member out of the web app.
 * @public
 */
export class McidUnauthorizedException extends AppBaseException {
    readonly module = 'mcid';
    readonly statusCode = EnumMcidStatusCodeError.unauthorized;
    readonly statusCodeKey = EnumMcidStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_GATEWAY;

    constructor(message = 'MCID refused credentials or scope') {
        super(message);
    }
}
