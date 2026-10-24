import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when an event ends before it starts.
 * @public
 */
export class EventInvalidDatesException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.invalidDates;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Event end must be after its start');
    }
}
