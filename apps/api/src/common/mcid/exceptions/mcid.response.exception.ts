import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';

/**
 * Raised when MCID returns a non-2xx status code (e.g. 404, 409, 422).
 * @public
 */
export class McidResponseException extends AppBaseException {
    readonly module = 'mcid';
    readonly statusCode = EnumMcidStatusCodeError.responseError;
    readonly statusCodeKey = EnumMcidStatusCodeError[this.statusCode];
    readonly httpStatus: HttpStatus;

    constructor(
        readonly responseStatus: number,
        message = `MCID responded with status ${responseStatus}`,
        metadata?: Record<string, unknown>,
    ) {
        super(message, { metadata });
        this.httpStatus =
            responseStatus in HttpStatus
                ? responseStatus
                : HttpStatus.BAD_REQUEST;
    }
}
