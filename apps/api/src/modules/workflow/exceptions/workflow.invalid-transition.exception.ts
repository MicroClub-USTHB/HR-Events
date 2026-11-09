import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/**
 * Raised when an invalid stage transition is requested.
 * @public
 */
export class WorkflowInvalidTransitionException extends AppBaseException {
    readonly module = 'workflow';
    readonly statusCode = EnumWorkflowStatusCodeError.invalidTransition;
    readonly statusCodeKey = EnumWorkflowStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor(message = 'Invalid stage transition') {
        super(message);
    }
}
