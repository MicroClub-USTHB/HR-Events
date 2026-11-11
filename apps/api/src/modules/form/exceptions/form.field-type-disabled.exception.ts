import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when attempting to add or set a disabled field type (e.g. file).
 * @public
 */
export class FormFieldTypeDisabledException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.fieldTypeDisabled;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Field type is disabled');
    }
}
