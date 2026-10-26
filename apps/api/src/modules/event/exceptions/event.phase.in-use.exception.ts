import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when a phase an event uses is deleted.
 * @public
 */
export class EventPhaseInUseException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.phaseInUse;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The phase is used by an event');
    }
}
