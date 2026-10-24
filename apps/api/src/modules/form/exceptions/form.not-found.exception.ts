import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when the requested form does not exist.
 * @public
 */
export class FormNotFoundException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.notFound;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Form not found');
    }
}
