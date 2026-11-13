import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSubmissionStatusCodeError } from '@modules/submission/enums/submission.status-code.enum';

/**
 * Single field validation failure on registration form submission.
 * @public
 */
export interface ISubmissionValidationError {
    field: string;
    message: string;
}

/**
 * Raised when submitted form answers fail validation rules.
 * @public
 */
export class SubmissionValidationException extends AppBaseException {
    readonly module = 'submission';
    readonly statusCode = EnumSubmissionStatusCodeError.validation;
    readonly statusCodeKey = EnumSubmissionStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor(readonly errors: ISubmissionValidationError[]) {
        super('Registration form validation failed', {
            metadata: { errors },
        });
    }
}
