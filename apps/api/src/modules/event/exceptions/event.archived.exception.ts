import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumEventStatusCodeError } from '@modules/event/enums/event.status-code.enum';

/**
 * Raised when an archived event is edited or archived again.
 * @public
 */
export class EventArchivedException extends AppBaseException {
    readonly module = 'event';
    readonly statusCode = EnumEventStatusCodeError.archived;
    readonly statusCodeKey = EnumEventStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('An archived event cannot be modified');
    }
}
