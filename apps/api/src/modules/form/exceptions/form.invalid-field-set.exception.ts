import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when the field set violates requirements (duplicate keys, altering mandatory discord_id, etc.).
 * @public
 */
export class FormInvalidFieldSetException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.invalidFieldSet;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor(message = 'Invalid form field set') {
        super(message);
    }
}
