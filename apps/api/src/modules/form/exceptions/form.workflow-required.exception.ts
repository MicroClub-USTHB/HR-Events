import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumFormStatusCodeError } from '@modules/form/enums/form.status-code.enum';

/**
 * Raised when a workflow is required for a registration form but was not provided.
 * @public
 */
export class FormWorkflowRequiredException extends AppBaseException {
    readonly module = 'form';
    readonly statusCode = EnumFormStatusCodeError.workflowRequired;
    readonly statusCodeKey = EnumFormStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor() {
        super('A workflow is required for a registration form');
    }
}
