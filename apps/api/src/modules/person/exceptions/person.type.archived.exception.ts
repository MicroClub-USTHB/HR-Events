import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPersonStatusCodeError } from '@modules/person/enums/person.status-code.enum';

/**
 * Raised when an archived person type would be used for something new.
 * @public
 */
export class PersonTypeArchivedException extends AppBaseException {
    readonly module = 'person';
    readonly statusCode = EnumPersonStatusCodeError.archived;
    readonly statusCodeKey = EnumPersonStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The person type is archived');
    }
}
