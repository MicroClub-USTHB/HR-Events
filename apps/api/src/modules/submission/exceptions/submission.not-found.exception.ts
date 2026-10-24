import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';

/**
 * Raised when the requested submission does not exist.
 * @public
 */
export class SubmissionNotFoundException extends AppBaseException {
    readonly module = 'submission';
    readonly statusCode = EnumSubmissionStatusCodeError.notFound;
    readonly statusCodeKey = EnumSubmissionStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Submission not found');
    }
}
