import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when attempting to open a form that does not meet readiness criteria.
 * @public
 */
export class FormNotReadyToOpenException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.notReadyToOpen;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor(message = 'Form is not ready to open') {
        super(message);
    }
}
