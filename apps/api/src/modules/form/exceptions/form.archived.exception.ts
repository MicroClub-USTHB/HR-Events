import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when an operation is attempted on an archived form.
 * @public
 */
export class FormArchivedException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.archived;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Form is archived');
    }
}
