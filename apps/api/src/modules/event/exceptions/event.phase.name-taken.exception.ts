import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when the phase name is already taken.
 * @public
 */
export class EventPhaseNameTakenException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.phaseNameTaken;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('A phase with this name already exists');
    }
}
