import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when the requested form field does not exist.
 * @public
 */
export class FormFieldNotFoundException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.fieldNotFound;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Form field not found');
    }
}
