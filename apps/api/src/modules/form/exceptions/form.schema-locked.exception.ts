import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when attempting a destructive schema modification on an open form.
 * @public
 */
export class FormSchemaLockedException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.schemaLocked;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Form schema is locked while form is open');
    }
}
