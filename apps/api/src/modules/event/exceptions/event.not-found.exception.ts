import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when the requested event does not exist.
 * @public
 */
export class EventNotFoundException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.notFound;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Event not found');
    }
}
