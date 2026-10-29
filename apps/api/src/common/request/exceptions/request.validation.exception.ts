import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumRequestStatusCodeError } from '@common/request/enums/request.status-code.enum';
import type { IRequestValidationError } from '@common/request/interfaces/request.interface';

/**
 * Raised when a request body, query or params fail their schema.
 * @public
 */
export class RequestValidationException extends AppBaseException {
    readonly module = 'request';
    readonly statusCode = EnumRequestStatusCodeError.validation;
    readonly statusCodeKey = EnumRequestStatusCodeError[this.statusCode];
    readonly httpStatus: HttpStatus;

    constructor(
        readonly errors: IRequestValidationError[],
        httpStatus: HttpStatus = HttpStatus.UNPROCESSABLE_ENTITY,
    ) {
        super('Request validation failed');
        this.httpStatus = httpStatus;
    }
}
