import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when the selected workflow belongs to another event.
 * @public
 */
export class FormWorkflowEventMismatchException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.workflowEventMismatch;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Selected workflow does not belong to the form event');
    }
}
