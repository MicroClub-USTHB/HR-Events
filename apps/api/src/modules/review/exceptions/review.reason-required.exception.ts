import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumReviewStatusCodeError } from '@modules/review/enums/review.status-code.enum';

/**
 * Raised when a rejection arrives without a reason.
 * @public
 */
export class ReviewReasonRequiredException extends AppBaseException {
    readonly module = 'review';
    readonly statusCode = EnumReviewStatusCodeError.reasonRequired;
    readonly statusCodeKey = EnumReviewStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor() {
        super('A reason is required to reject');
    }
}
