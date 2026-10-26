import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';

/**
 * Raised when MCID is unreachable, times out, or responds with 5xx.
 * @public
 */
export class McidUnavailableException extends AppBaseException {
    readonly module = 'mcid';
    readonly statusCode = EnumMcidStatusCodeError.unavailable;
    readonly statusCodeKey = EnumMcidStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor(message = 'MCID service is unavailable', rawError?: unknown) {
        super(message, { rawError });
    }
}
