import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWorkflowStatusCodeError } from '@modules/workflow/enums/workflow.status-code.enum';

/**
 * Raised when moving an event person to accepted, waitlisted or rejected without a review decision.
 * @public
 */
export class WorkflowDecisionRequiredException extends AppBaseException {
    readonly module = 'workflow';
    readonly statusCode = EnumWorkflowStatusCodeError.decisionRequired;
    readonly statusCodeKey = EnumWorkflowStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super(
            'Moving an event person to accepted, waitlisted or rejected requires a review decision',
        );
    }
}
