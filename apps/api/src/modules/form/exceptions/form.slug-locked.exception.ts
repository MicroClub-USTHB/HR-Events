import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when changing the slug (the public link) of a form that has been opened.
 * @public
 */
export class FormSlugLockedException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.slugLocked;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super(
            'The slug cannot change once the form has been opened: shared links would break',
        );
    }
}
