import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumCheckinStatusCodeError } from '@modules/checkin/enums/checkin.status-code.enum';

/**
 * Raised when the event person's workflow has no attended stage to move it to.
 * @public
 */
export class CheckinNoAttendedStageException extends AppBaseException {
    readonly module = 'checkin';
    readonly statusCode = EnumCheckinStatusCodeError.noAttendedStage;
    readonly statusCodeKey = EnumCheckinStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Workflow has no attended stage');
    }
}
