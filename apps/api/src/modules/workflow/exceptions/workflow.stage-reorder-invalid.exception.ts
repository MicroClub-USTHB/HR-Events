import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/**
 * Raised when the stage reorder payload does not match the workflow stages.
 * @public
 */
export class WorkflowStageReorderInvalidException extends AppBaseException {
    readonly module = 'workflow';
    readonly statusCode = EnumWorkflowStatusCodeError.stageReorderInvalid;
    readonly statusCodeKey = EnumWorkflowStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor() {
        super(
            'Invalid stage reorder request: stage IDs must match all existing workflow stages',
        );
    }
}
