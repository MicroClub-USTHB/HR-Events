import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when the form slug is already taken by another active form.
 * @public
 */
export class FormSlugTakenException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.slugTaken;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Form slug already taken');
    }
}
