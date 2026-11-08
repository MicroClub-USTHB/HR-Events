import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';

/**
 * Raised when the requested event person does not exist.
 * @public
 */
export class EventPersonNotFoundException extends AppBaseException {
    readonly module = 'person';
    readonly statusCode = EnumPersonStatusCodeError.eventPersonNotFound;
    readonly statusCodeKey = EnumPersonStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Event person not found');
    }
}
