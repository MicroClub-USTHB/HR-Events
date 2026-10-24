import { HttpStatus } from '@nestjs/common';
import { EnumAppStatusCodeError } from '@app/enums/app.status-code.enum';
import { AppBaseException } from '@app/exceptions/app.base.exception';

/**
 * Wraps any unexpected error; the cause travels in `rawError` and is never sent to the client.
 * @public
 */
export class AppUnknownException extends AppBaseException {
    readonly module = 'app';
    readonly statusCode = EnumAppStatusCodeError.unknown;
    readonly statusCodeKey = EnumAppStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;

    constructor(rawError?: unknown) {
        super('Internal server error', { rawError });
    }
}
