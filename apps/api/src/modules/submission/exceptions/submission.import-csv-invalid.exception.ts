import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';

/**
 * Raised when an imported CSV file is empty, malformed, or missing required headers.
 * @public
 */
export class SubmissionImportCsvInvalidException extends AppBaseException {
    readonly module = 'submission';
    readonly statusCode = EnumSubmissionStatusCodeError.importCsvInvalid;
    readonly statusCodeKey = EnumSubmissionStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor(reason = 'Invalid or empty CSV file') {
        super(`CSV import failed: ${reason}`);
    }
}
