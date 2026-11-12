import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when a form is closed and no longer accepts submissions.
 * @public
 */
export class FormClosedException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.formClosed;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.GONE;

    constructor() {
        super('Form is closed');
    }
}
