import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';

/**
 * Raised when another pull operation is already running for the form.
 * @public
 */
export class SubmissionPullAlreadyRunningException extends AppBaseException {
    readonly module = 'submission';
    readonly statusCode = EnumSubmissionStatusCodeError.pullAlreadyRunning;
    readonly statusCodeKey = EnumSubmissionStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A submission pull is already running for this form');
    }
}
