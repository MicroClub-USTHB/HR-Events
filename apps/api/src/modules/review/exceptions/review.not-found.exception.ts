import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumReviewStatusCodeError } from '@modules/review/enums/review.status-code.enum';

/**
 * Raised when the requested review does not exist.
 * @public
 */
export class ReviewNotFoundException extends AppBaseException {
    readonly module = 'review';
    readonly statusCode = EnumReviewStatusCodeError.notFound;
    readonly statusCodeKey = EnumReviewStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Review not found');
    }
}
