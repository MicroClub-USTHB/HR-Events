import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/**
 * Raised when a workflow name is already taken within the event or defaults.
 * @public
 */
export class WorkflowNameTakenException extends AppBaseException {
    readonly module = 'workflow';
    readonly statusCode = EnumWorkflowStatusCodeError.nameTaken;
    readonly statusCodeKey = EnumWorkflowStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A workflow with this name already exists');
    }
}
