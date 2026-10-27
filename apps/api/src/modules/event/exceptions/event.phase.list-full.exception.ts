import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when the phase list already has the maximum number of phases.
 * @public
 */
export class EventPhaseListFullException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.phaseListFull;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The event phase list is full');
    }
}
