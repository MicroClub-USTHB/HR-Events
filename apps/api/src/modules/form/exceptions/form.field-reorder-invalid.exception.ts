import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when the list of field IDs provided for reordering is invalid or incomplete.
 * @public
 */
export class FormFieldReorderInvalidException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.fieldReorderInvalid;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Field reorder list is invalid or does not match form fields');
    }
}
