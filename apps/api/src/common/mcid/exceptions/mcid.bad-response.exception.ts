import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumMcidStatusCodeError } from '@common/mcid/enums/mcid.status-code.enum';

/**
 * Raised when MCID returns a response that fails zod schema validation.
 * @public
 */
export class McidBadResponseException extends AppBaseException {
    readonly module = 'mcid';
    readonly statusCode = EnumMcidStatusCodeError.badResponse;
    readonly statusCodeKey = EnumMcidStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_GATEWAY;

    constructor(
        message = 'MCID returned an unexpected response format',
        metadata?: Record<string, unknown>,
    ) {
        super(message, { metadata });
    }
}
