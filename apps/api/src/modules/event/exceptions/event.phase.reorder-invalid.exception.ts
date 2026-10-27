import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when a reorder does not name every phase exactly once.
 * @public
 */
export class EventPhaseReorderInvalidException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.phaseReorderInvalid;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.BAD_REQUEST;

    constructor() {
        super('The reorder must name every phase exactly once');
    }
}
