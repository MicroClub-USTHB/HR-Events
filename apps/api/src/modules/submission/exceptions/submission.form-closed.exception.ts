import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';

/**
 * Raised when attempting to submit answers to a closed registration form.
 * @public
 */
export class SubmissionFormClosedException extends AppBaseException {
    readonly module = 'submission';
    readonly statusCode = EnumSubmissionStatusCodeError.formClosed;
    readonly statusCodeKey = EnumSubmissionStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.GONE;

    constructor() {
        super('Registration form is closed');
    }
}
