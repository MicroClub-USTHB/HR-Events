import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/**
 * Raised when attempting to assign an archived person type to a workflow.
 * @public
 */
export class WorkflowTypeArchivedException extends AppBaseException {
    readonly module = 'workflow';
    readonly statusCode = EnumWorkflowStatusCodeError.typeArchived;
    readonly statusCodeKey = EnumWorkflowStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Cannot assign an archived person type to a workflow');
    }
}
