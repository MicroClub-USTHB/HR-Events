import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumReviewStatusCodeError } from '@modules/review/enums/review.status-code.enum';

/**
 * Raised when no target stage was given and several stages of the requested
 * kind exist, so the API cannot pick one on its own.
 * @public
 */
export class ReviewAmbiguousTargetException extends AppBaseException {
    readonly module = 'review';
    readonly statusCode = EnumReviewStatusCodeError.ambiguousTarget;
    readonly statusCodeKey = EnumReviewStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Several stages of this kind exist; choose a target stage');
    }
}
