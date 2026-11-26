import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/**
 * Raised when attempting to delete a workflow that still holds event persons.
 * @public
 */
export class WorkflowHoldsEventPersonsException extends AppBaseException {
    readonly module = 'workflow';
    readonly statusCode = EnumWorkflowStatusCodeError.workflowHoldsEventPersons;
    readonly statusCodeKey = EnumWorkflowStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Cannot delete a workflow that still holds event persons');
    }
}
