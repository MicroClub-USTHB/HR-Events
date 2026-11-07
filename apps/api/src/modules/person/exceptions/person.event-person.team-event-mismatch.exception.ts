import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';

/**
 * Raised when the team assigned to an event person belongs to another event.
 * @public
 */
export class EventPersonTeamEventMismatchException extends AppBaseException {
    readonly module = 'person';
    readonly statusCode =
        EnumPersonStatusCodeError.eventPersonTeamEventMismatch;
    readonly statusCodeKey = EnumPersonStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The team belongs to another event');
    }
}
