import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when attempting an invalid form status transition.
 * @public
 */
export class FormInvalidStatusTransitionException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.invalidStatusTransition;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Invalid form status transition');
    }
}
